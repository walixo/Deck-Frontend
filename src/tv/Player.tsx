import { useCallback, useEffect, useRef, useState } from 'react';
import type Hls from 'hls.js';
import { cn } from '@/lib/utils';
import type { TvAiring } from './tvApi';
import { lagosTime } from './time';

const isHls = (url: string): boolean => /\.m3u8(\?|$)/i.test(url);

/** Seconds into the airing, by the server's clock. */
const positionOf = (airing: TvAiring, skew: number): number =>
  (Date.now() + skew - new Date(airing.startedAt).getTime()) / 1000;

/** How far the picture may wander before it is pulled back to the schedule. */
const DRIFT_LIMIT_SEC = 3;

/**
 * The picture.
 *
 * Deliberately not a video player: there is no pause, no scrubber and no
 * skip, because this is a channel and everyone watching is at the same point.
 * Sound and full screen are the only controls. It starts muted, because no
 * browser lets a page start playing sound on its own — the first tap unmutes.
 */
export function Player({
  airing,
  skew,
  offAirUntil,
}: {
  airing: TvAiring | null;
  skew: number;
  /** Shown on the card when nothing is on. */
  offAirUntil: string | null;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [ended, setEnded] = useState(false);

  const url = airing?.episode.playbackUrl ?? '';
  const key = airing ? `${airing.episode.id}@${airing.startedAt}` : '';

  /* Jump to where the schedule says we are, and play. */
  const sync = useCallback(() => {
    const element = video.current;
    if (!element || !airing) return;
    const target = positionOf(airing, skew);
    const length = Number.isFinite(element.duration) ? element.duration : Infinity;
    if (target >= length - 0.5) {
      setEnded(true);
      return;
    }
    if (Math.abs(element.currentTime - target) > DRIFT_LIMIT_SEC) {
      element.currentTime = Math.max(0, target);
    }
    element.play().then(
      () => setBlocked(false),
      /* Only a refusal to autoplay needs the viewer; anything else (a load
         cut short by the next video, a source that failed) is not theirs to fix. */
      (error: DOMException) => setBlocked(error.name === 'NotAllowedError'),
    );
  }, [airing, skew]);

  /* Load each new airing's video. */
  useEffect(() => {
    const element = video.current;
    if (!element || !url) return;
    setEnded(false);
    setBuffering(true);
    let hls: Hls | null = null;
    let cancelled = false;

    if (isHls(url) && !element.canPlayType('application/vnd.apple.mpegurl')) {
      /* Safari plays HLS natively; everything else gets hls.js, fetched only
         when it is needed so the guide never downloads a video engine. */
      void import('hls.js').then(({ default: HlsJs }) => {
        if (cancelled) return;
        if (!HlsJs.isSupported()) {
          element.src = url;
          return;
        }
        hls = new HlsJs({ capLevelToPlayerSize: true });
        hls.loadSource(url);
        hls.attachMedia(element);
      });
    } else {
      element.src = url;
    }

    return () => {
      cancelled = true;
      hls?.destroy();
      element.removeAttribute('src');
      element.load();
    };
  }, [url, key]);

  /* Re-check the drift every few seconds, and whenever the tab comes back. */
  useEffect(() => {
    if (!airing) return;
    const every = setInterval(sync, 5_000);
    const onVisible = () => document.visibilityState === 'visible' && sync();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(every);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [airing, sync]);

  const toggleSound = () => {
    const element = video.current;
    if (!element) return;
    element.muted = !element.muted;
    setMuted(element.muted);
    if (!element.muted) sync();
  };

  const fullscreen = () => {
    const element = frame.current;
    if (!element) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void element.requestFullscreen?.();
  };

  return (
    <div
      ref={frame}
      className="relative aspect-video w-full overflow-hidden rounded-[28px] bg-black shadow-hard-xl"
    >
      {airing && (
        <video
          ref={video}
          className="size-full object-contain"
          muted={muted}
          playsInline
          autoPlay
          preload="auto"
          poster={airing.episode.thumbnailUrl || undefined}
          onLoadedMetadata={sync}
          onWaiting={() => setBuffering(true)}
          onPlaying={() => setBuffering(false)}
          onEnded={() => setEnded(true)}
          /* A video that will not load is treated like one that ended: the
             card says we are back in a moment, and the next answer moves on. */
          onError={() => setEnded(true)}
          onPause={() => {
            /* Nobody pauses live TV; an unexpected pause is the browser's. */
            if (!ended && document.visibilityState === 'visible') sync();
          }}
          aria-label={`${airing.episode.show?.title ?? 'Deck TV'}: ${airing.episode.title}`}
        />
      )}

      {/* Off air, or between the end of one video and the next answer. */}
      {(!airing || ended) && (
        <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_40%,#1e2450,#050508_70%)] p-6 text-center text-white">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/60">
              Deck TV
            </p>
            <p className="mt-3 text-2xl font-medium tracking-[-0.03em] sm:text-3xl">
              {airing ? 'Back in a moment' : 'Off air'}
            </p>
            {!airing && offAirUntil && (
              <p className="mt-2 text-sm text-white/60">
                Programmes resume at {lagosTime(offAirUntil)} Lagos time
              </p>
            )}
          </div>
        </div>
      )}

      {airing && !ended && buffering && !blocked && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="size-10 animate-spin rounded-full border-2 border-white/25 border-t-white" />
        </div>
      )}

      {airing && blocked && (
        <button
          type="button"
          onClick={sync}
          className="absolute inset-0 grid place-items-center bg-black/40 text-white"
        >
          <span className="glass-primary px-7 py-4 font-mono text-[12px] uppercase tracking-[0.16em]">
            Watch
          </span>
        </button>
      )}

      {airing && !ended && (
        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-white backdrop-blur">
            <span
              className={cn(
                'size-2 rounded-full',
                airing.kind === 'programme' ? 'animate-pulse bg-[#ff3b30]' : 'bg-white/50',
              )}
            />
            {airing.kind === 'programme' ? 'On air' : 'Deck TV'}
          </span>
        </div>
      )}

      {airing && !ended && (
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-end gap-2 bg-gradient-to-t from-black/60 to-transparent p-4">
          <button
            type="button"
            onClick={toggleSound}
            className={cn(
              'rounded-full px-4 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.14em] backdrop-blur transition-colors',
              muted
                ? 'bg-white text-black hover:bg-white/90'
                : 'bg-black/55 text-white hover:bg-black/70',
            )}
          >
            {muted ? 'Tap for sound' : 'Mute'}
          </button>
          <button
            type="button"
            onClick={fullscreen}
            className="rounded-full bg-black/55 px-4 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-white backdrop-blur transition-colors hover:bg-black/70"
          >
            Full screen
          </button>
        </div>
      )}
    </div>
  );
}
