import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * The time until Match opens, as a timer pill: one big figure inside a dark
 * capsule, ringed by a pink-to-violet line that drains from the top centre
 * outwards as the wait runs down. Opening time is when the ring is gone.
 *
 * `from` is when this wait began (last night's close), so the ring shows how
 * much of tonight's wait is left rather than an arbitrary scale.
 *
 * A digit that changes rolls up into place: transform only, on the one digit
 * that changed, so the per-second cost stays a single composited animation.
 * The clock is its own and stops while the tab is hidden, coming back in step
 * because the first thing waking does is re-read the time.
 */

const UNITS = ['hours', 'minutes', 'seconds'] as const;

function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      setNow(Date.now());
      /* Just past the next whole second, so a figure changes when the clock does. */
      timer = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    };
    const start = () => {
      window.clearTimeout(timer);
      tick();
    };
    const onVisibility = () => {
      if (document.hidden) window.clearTimeout(timer);
      else start();
    };
    start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);
  return now;
}

/** The pill's size, for drawing the ring with true corners at any width. */
function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    /* The whole box, padding included: the ring runs round the outside. */
    const observer = new ResizeObserver(() => {
      setSize({ width: element.offsetWidth, height: element.offsetHeight });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}

/**
 * A rounded rectangle traced clockwise from the middle of its top edge, so a
 * dash centred on the halfway point sits at the bottom and shrinks towards it.
 */
function ringPath(width: number, height: number, inset: number) {
  const x0 = inset;
  const y0 = inset;
  const x1 = width - inset;
  const y1 = height - inset;
  const r = Math.min((y1 - y0) / 2, 40);
  const mid = width / 2;
  return [
    `M ${mid} ${y0}`,
    `H ${x1 - r}`,
    `A ${r} ${r} 0 0 1 ${x1} ${y0 + r}`,
    `V ${y1 - r}`,
    `A ${r} ${r} 0 0 1 ${x1 - r} ${y1}`,
    `H ${x0 + r}`,
    `A ${r} ${r} 0 0 1 ${x0} ${y1 - r}`,
    `V ${y0 + r}`,
    `A ${r} ${r} 0 0 1 ${x0 + r} ${y0}`,
    `Z`,
  ].join(' ');
}

/** One digit, rolling up when it changes. Keyed by value so only changed digits move. */
function Digit({ value }: { value: string }) {
  return (
    <span className="relative inline-block overflow-hidden">
      <span key={value} className="inline-block animate-[rise_0.32s_cubic-bezier(0.2,0.8,0.2,1)]">
        {value}
      </span>
    </span>
  );
}

export function Countdown({ to, from }: { to: number; from: number }) {
  const now = useNow();
  const [ref, { width, height }] = useSize<HTMLDivElement>();

  const left = Math.max(0, Math.floor((to - now) / 1000));
  const values = [Math.floor(left / 3600), Math.floor((left % 3600) / 60), left % 60];
  /* What's left of tonight's wait, 1 at last night's close and 0 at opening. */
  const share = Math.min(1, Math.max(0, (to - now) / Math.max(1, to - from)));
  const figure = [
    ...(values[0] ? [String(values[0])] : []),
    values[0] ? String(values[1]).padStart(2, '0') : String(values[1]),
    String(values[2]).padStart(2, '0'),
  ].join(':');

  const stroke = 6;
  const inset = 10;

  return (
    <div
      role="timer"
      aria-label={`Opens in ${UNITS.map((unit, i) => `${values[i]} ${unit}`).join(', ')}`}
      className="mt-6 flex justify-center"
    >
      <div
        ref={ref}
        className="relative flex min-w-[min(100%,20rem)] items-center justify-center rounded-[46px] bg-[#1b161d] px-12 py-8 shadow-[0_24px_60px_rgb(0_0_0_/_0.45),inset_0_1px_0_rgb(255_255_255_/_0.06)]"
      >
        {width > 0 && (
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
          >
            <defs>
              <linearGradient id="countdown-ring" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ff5c8a" />
                <stop offset="55%" stopColor="#ff7a8f" />
                <stop offset="100%" stopColor="#b77cff" />
              </linearGradient>
            </defs>
            {/* The track the ring drains from. */}
            <path
              d={ringPath(width, height, inset)}
              fill="none"
              stroke="rgb(255 255 255 / 0.07)"
              strokeWidth={stroke}
            />
            {/* What's left, centred on the bottom: gone first at the top. */}
            <path
              d={ringPath(width, height, inset)}
              pathLength={1}
              fill="none"
              stroke="url(#countdown-ring)"
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={`0 ${(1 - share) / 2} ${share} 1`}
              className="drop-shadow-[0_0_10px_rgb(255_92_138_/_0.45)] transition-[stroke-dasharray] duration-1000 ease-linear"
            />
          </svg>
        )}
        <span
          aria-hidden="true"
          className="relative flex font-mono text-[clamp(2.75rem,13vw,4rem)] font-bold leading-none tracking-[-0.05em] tabular-nums"
        >
          {[...figure].map((char, index) =>
            char === ':' ? (
              <span key={`colon-${index}`} className="px-[0.04em] text-white/35">
                :
              </span>
            ) : (
              <Digit key={`${figure.length}-${index}`} value={char} />
            ),
          )}
        </span>
      </div>
    </div>
  );
}
