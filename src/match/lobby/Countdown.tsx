import { Fragment, useEffect, useState } from 'react';

/**
 * Hours, minutes and seconds until `to` — bare numerals, nothing around them.
 *
 * Each figure used to sit in an 86×72 tile with a border and a fill, and a new
 * number dropped in from behind a `blur(4px)` every second. Twenty hours out
 * that is a blur transition some sixty-eight thousand times before the night
 * even opens, which is also why the seconds read as smeared in a screenshot.
 * The weight carries it now: no tile, no border, no fill, and nothing moves.
 *
 * It keeps its own clock so nothing else re-renders to drive it, and stops
 * that clock while the tab is hidden — a backgrounded Match costs nothing, and
 * comes back in step because the first thing waking does is re-read the time.
 */

const UNITS = ['hours', 'minutes', 'seconds'] as const;

export function Countdown({ to }: { to: number }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let timer = 0;
    const tick = () => {
      setNow(Date.now());
      /* Aimed just past the next whole second, so a figure changes when the
         clock does instead of drifting a few milliseconds later each time. */
      timer = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    };
    const start = () => {
      window.clearTimeout(timer);
      setNow(Date.now());
      timer = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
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

  const left = Math.max(0, Math.floor((to - now) / 1000));
  const values = [Math.floor(left / 3600), Math.floor((left % 3600) / 60), left % 60];

  return (
    <div
      role="timer"
      aria-label={`Opens in ${UNITS.map((unit, i) => `${values[i]} ${unit}`).join(', ')}`}
      className="mt-5 flex items-start justify-center gap-1"
    >
      {UNITS.map((unit, index) => (
        <Fragment key={unit}>
          {index > 0 && (
            <span
              aria-hidden="true"
              className="px-1 font-mono text-[clamp(2rem,9vw,2.75rem)] font-normal leading-[1.35] text-white/20"
            >
              :
            </span>
          )}
          {/* Hidden from readers: the `role="timer"` label above already says
              the whole thing in words, and three of these would say it again
              a digit at a time. */}
          <div aria-hidden="true" className="flex flex-col items-center gap-2.5">
            <span className="font-mono text-[clamp(3rem,15vw,4.5rem)] font-bold leading-[0.95] tracking-[-0.05em] tabular-nums">
              {String(values[index]).padStart(2, '0')}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/55">
              {unit}
            </span>
          </div>
        </Fragment>
      ))}
    </div>
  );
}
