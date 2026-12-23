import { apiUrl } from '@/lib/api';

/**
 * A call to an AI companion, from the browser's side: the microphone goes up
 * as 16 kHz sound, their voice comes down as 24 kHz sound, and Deck's server
 * sits between this and the voice model, so the call ends when the credit does.
 */

/** What the call is costing Deck. Only sent by test servers. */
export interface CompanionCost {
  minor: number;
  cachedShare: number;
  tokens: number;
}

export interface CompanionMeter {
  seconds: number;
  spentMinor: number;
  balanceMinor: number;
  leftSeconds: number;
  cost?: CompanionCost;
}

export interface CompanionEnded {
  reason: 'left' | 'credit' | 'limit' | 'lost' | 'failed' | 'replaced' | 'restart' | 'age';
  seconds: number;
  spentMinor: number;
  balanceMinor: number;
  cost?: CompanionCost;
}

type ServerMessage =
  | { type: 'live' }
  | { type: 'interrupted' }
  | { type: 'turn' }
  | { type: 'words'; who: 'them' | 'companion'; text: string }
  | ({ type: 'meter' } & CompanionMeter)
  | ({ type: 'ended' } & CompanionEnded);

export interface CompanionHandlers {
  onLive: () => void;
  onMeter: (meter: CompanionMeter) => void;
  /** What the companion is saying, as it grows; empty when a new turn starts. */
  onCaption: (text: string) => void;
  /** Null when the line dropped before the server could say how it ended. */
  onEnded: (ended: CompanionEnded | null) => void;
}

const VOICE_RATE = 24_000;

/**
 * Runs beside the microphone: averages whatever rate the device records at
 * down to 16 kHz and hands it over a tenth of a second at a time.
 */
const MIC_WORKLET = `
class Mic extends AudioWorkletProcessor {
  constructor() { super(); this.out = new Int16Array(1600); this.n = 0; this.sum = 0; this.count = 0; this.at = 0; }
  process(inputs) {
    const input = inputs[0][0];
    if (!input) return true;
    const step = 16000 / sampleRate;
    for (let i = 0; i < input.length; i++) {
      this.sum += input[i]; this.count++; this.at += step;
      if (this.at < 1) continue;
      this.at -= 1;
      const v = Math.max(-1, Math.min(1, this.sum / this.count));
      this.out[this.n++] = v * 32767; this.sum = 0; this.count = 0;
      if (this.n === this.out.length) { this.port.postMessage(this.out.slice().buffer); this.n = 0; }
    }
    return true;
  }
}
registerProcessor('match-mic', Mic);`;

const loudness = (meter: AnalyserNode, data: Uint8Array<ArrayBuffer>) => {
  meter.getByteTimeDomainData(data);
  let sum = 0;
  for (const value of data) sum += ((value - 128) / 128) ** 2;
  return Math.min(1, Math.sqrt(sum / data.length) * 4);
};

export class CompanionCall {
  private socket: WebSocket | null = null;
  private readonly mine: AnalyserNode;
  private readonly theirs: AnalyserNode;
  private readonly data = new Uint8Array(512);
  private readonly playing = new Set<AudioBufferSourceNode>();
  private playUntil = 0;
  private caption = '';
  private newTurn = true;
  private done = false;

  /** `context` must be made and resumed in the tap that starts the call. */
  constructor(
    private readonly context: AudioContext,
    private readonly mic: MediaStream,
    private readonly handlers: CompanionHandlers,
  ) {
    this.mine = context.createAnalyser();
    this.theirs = context.createAnalyser();
    this.mine.fftSize = this.theirs.fftSize = 512;
    this.theirs.connect(context.destination);
  }

  /** `address` is where the server said to connect; without one, the page's own address. */
  async start(ticket: string, address?: string | null): Promise<void> {
    const code = URL.createObjectURL(new Blob([MIC_WORKLET], { type: 'text/javascript' }));
    try {
      await this.context.audioWorklet.addModule(code);
    } finally {
      URL.revokeObjectURL(code);
    }
    if (this.done) return;
    const source = this.context.createMediaStreamSource(this.mic);
    const worklet = new AudioWorkletNode(this.context, 'match-mic', { numberOfOutputs: 0 });
    source.connect(this.mine);
    source.connect(worklet);

    const url = new URL(address || apiUrl('/match/companion/live'), window.location.href);
    if (url.protocol === 'https:') url.protocol = 'wss:';
    else if (url.protocol === 'http:') url.protocol = 'ws:';
    const socket = new WebSocket(url);
    socket.binaryType = 'arraybuffer';
    this.socket = socket;
    socket.onopen = () => socket.send(ticket);
    socket.onmessage = ({ data }: MessageEvent<ArrayBuffer | string>) => {
      if (typeof data === 'string') this.hear(JSON.parse(data) as ServerMessage);
      else this.play(data);
    };
    socket.onclose = () => this.finish(null);
    worklet.port.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
      if (socket.readyState === WebSocket.OPEN) socket.send(data);
    };
  }

  private hear(message: ServerMessage): void {
    if (message.type === 'live') this.handlers.onLive();
    else if (message.type === 'meter') this.handlers.onMeter(message);
    else if (message.type === 'interrupted') this.hush();
    else if (message.type === 'turn') this.newTurn = true;
    else if (message.type === 'ended') this.finish(message);
    else if (message.who === 'companion') {
      this.caption = this.newTurn ? message.text : this.caption + message.text;
      this.newTurn = false;
      this.handlers.onCaption(this.caption.trim());
    }
  }

  /** Queues a piece of their voice straight after the last one. */
  private play(bytes: ArrayBuffer): void {
    const samples = new Int16Array(bytes);
    if (!samples.length) return;
    const buffer = this.context.createBuffer(1, samples.length, VOICE_RATE);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) channel[i] = samples[i] / 32768;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.connect(this.theirs);
    /* A small cushion after a gap, so a late piece doesn't click. */
    const at = Math.max(this.playUntil, this.context.currentTime + 0.06);
    source.start(at);
    this.playUntil = at + buffer.duration;
    this.playing.add(source);
    source.onended = () => this.playing.delete(source);
  }

  /** They were talked over: drop whatever they had left to say. */
  private hush(): void {
    for (const source of this.playing) source.stop();
    this.playing.clear();
    this.playUntil = 0;
    this.newTurn = true;
  }

  levels(): { mine: number; theirs: number } {
    return { mine: loudness(this.mine, this.data), theirs: loudness(this.theirs, this.data) };
  }

  /** Silence is still sent while muted, which keeps the line open. */
  mute(muted: boolean): void {
    for (const track of this.mic.getAudioTracks()) track.enabled = !muted;
  }

  /** Hangs up. `onEnded` follows with what it came to. */
  leave(): void {
    this.hush();
    if (this.socket?.readyState === WebSocket.OPEN)
      this.socket.send(JSON.stringify({ type: 'leave' }));
    else this.finish(null);
  }

  /** Lets go of everything without telling the screen, as when it closes. */
  drop(): void {
    this.done = true;
    this.release();
  }

  private finish(ended: CompanionEnded | null): void {
    if (this.done) return;
    this.done = true;
    /* Let a goodbye finish before the sound is taken away. */
    const tail = Math.max(0, this.playUntil - this.context.currentTime);
    window.setTimeout(() => this.release(), Math.min(tail, 6) * 1000);
    this.handlers.onEnded(ended);
  }

  private release(): void {
    for (const track of this.mic.getTracks()) track.stop();
    this.socket?.close();
    if (this.context.state !== 'closed') void this.context.close().catch(() => undefined);
  }
}
