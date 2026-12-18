/**
 * Uploads a file to Cloudflare Stream over tus, in resumable chunks.
 *
 * Episodes are gigabytes, so they go straight from the browser to Cloudflare
 * rather than through Deck's API. The API hands over a one-time upload URL
 * (no credentials of ours travel with it) and this sends the file to it in
 * 50 MiB pieces. Stream wants every piece but the last to be a multiple of
 * 256 KiB and at least 5 MiB; 50 MiB is both, and is what Cloudflare suggests.
 *
 * A piece that fails is retried after asking the server how much it already
 * has (a tus HEAD), so a dropped connection resumes rather than restarting.
 */

const CHUNK = 50 * 1024 * 1024;
const RETRIES = 4;

function send(
  method: 'PATCH' | 'HEAD',
  url: string,
  offset: number,
  body: Blob | null,
  onProgress: (sent: number) => void,
): Promise<number> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.setRequestHeader('Tus-Resumable', '1.0.0');
    if (method === 'PATCH') {
      xhr.setRequestHeader('Upload-Offset', String(offset));
      xhr.setRequestHeader('Content-Type', 'application/offset+octet-stream');
      xhr.upload.onprogress = (event) => onProgress(event.loaded);
    }
    xhr.onload = () => {
      const next = Number(xhr.getResponseHeader('Upload-Offset'));
      if (xhr.status >= 200 && xhr.status < 300 && Number.isFinite(next)) resolve(next);
      else reject(new Error(`Upload refused (HTTP ${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error('The connection dropped'));
    xhr.send(body);
  });
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function tusUpload(
  url: string,
  file: File,
  onProgress: (fraction: number) => void,
): Promise<void> {
  let offset = 0;
  let failures = 0;
  while (offset < file.size) {
    const piece = file.slice(offset, offset + CHUNK);
    try {
      offset = await send('PATCH', url, offset, piece, (sent) =>
        onProgress((offset + sent) / file.size),
      );
      failures = 0;
      onProgress(offset / file.size);
    } catch (error) {
      failures += 1;
      if (failures > RETRIES) throw error;
      await pause(1_000 * 2 ** failures);
      /* Ask where the server got to before sending again. */
      offset = await send('HEAD', url, 0, null, () => undefined).catch(() => offset);
    }
  }
}
