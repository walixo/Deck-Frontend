import { useRef, useState, type PointerEvent, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { MatchZone } from './matchApi';
import { LOVE } from './styles';

/**
 * Match's controls: one family of soft-cornered bars, white thumbs and a
 * pink-to-violet fill. `data-shape` marks the parts that travel when one
 * control turns into another during setup (see `useMorph`).
 */

const REST = 'bg-white/[0.1]';
const FOCUS =
  'outline-none focus-visible:ring-2 focus-visible:ring-[#ff8fab] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0a09]';

function Tick({ shown, className }: { shown: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('shrink-0', className)}
    >
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        pathLength={1}
        strokeDasharray="1"
        strokeDashoffset={shown ? 0 : 1}
        className={cn(
          'transition-[stroke-dashoffset,opacity] duration-300 ease-out motion-reduce:transition-none',
          !shown && 'opacity-0',
        )}
      />
    </svg>
  );
}

/** On or off. The thumb stretches while pressed; a tick shows it is on. */
export function Switch({
  on,
  label,
  onToggle,
}: {
  on: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onToggle}
      className={cn(
        'group relative h-8 w-[56px] shrink-0 rounded-[10px] transition-colors',
        on ? LOVE : REST,
        FOCUS,
      )}
    >
      <Tick shown={on} className="absolute left-2 top-2 size-4 text-white" />
      <span
        className={cn(
          'absolute inset-y-1 rounded-[7px] bg-white shadow-[0_2px_8px_rgb(0_0_0_/_0.3)] transition-[left,right] duration-300 ease-[cubic-bezier(0.3,1.3,0.4,1)] motion-reduce:transition-none',
          on
            ? 'left-[30px] right-1 group-active:left-[25px]'
            : 'left-1 right-[30px] group-active:right-[25px]',
        )}
      />
    </button>
  );
}

/** One thing to agree to: the box fills and ticks, and all the words can be tapped. */
export function BigCheck({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-4 text-[15px] leading-relaxed text-white/75">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        data-shape=""
        className={cn(
          'grid size-14 shrink-0 place-items-center rounded-[16px] text-white transition-transform active:scale-[0.94] peer-focus-visible:ring-2 peer-focus-visible:ring-[#ff8fab]',
          checked ? LOVE : 'bg-white/[0.14]',
        )}
      >
        <Tick shown={checked} className="size-8" />
      </span>
      <span>{children}</span>
    </label>
  );
}

export const AGE_MIN = 18;
const AGE_MAX = 99;
/* Dragging covers the ages nearly everyone is, so each year is wide enough to
   hit; the buttons and arrow keys carry on to 99. */
const AGE_DRAG_MAX = 65;
const THUMB = 30;
const INSET = 4;

/**
 * An age: drag to roughly right, then − and + for the exact year. Nobody's
 * age is assumed — until it is touched the number is only a hint.
 */
export function AgeSlider({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (age: number) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const age = value ?? AGE_MIN;
  const share = (Math.min(age, AGE_DRAG_MAX) - AGE_MIN) / (AGE_DRAG_MAX - AGE_MIN);
  const left = `calc(${INSET}px + (100% - ${THUMB + INSET * 2}px) * ${share})`;

  const set = (next: number) => onChange(Math.min(AGE_MAX, Math.max(AGE_MIN, next)));
  const follow = (event: PointerEvent) => {
    const box = track.current!.getBoundingClientRect();
    const room = box.width - THUMB - INSET * 2;
    const at = Math.min(1, Math.max(0, (event.clientX - box.left - INSET - THUMB / 2) / room));
    set(Math.round(AGE_MIN + at * (AGE_DRAG_MAX - AGE_MIN)));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const next = {
      ArrowRight: age + 1,
      ArrowUp: age + 1,
      ArrowLeft: age - 1,
      ArrowDown: age - 1,
      PageUp: age + 5,
      PageDown: age - 5,
      Home: AGE_MIN,
      End: AGE_MAX,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    set(next);
  };
  const slide = dragging
    ? ''
    : 'transition-[left,width] duration-300 ease-[cubic-bezier(0.3,1.2,0.4,1)] motion-reduce:transition-none';

  const nudge = (by: number, name: string, path: string) => (
    <button
      type="button"
      data-shape=""
      aria-label={name}
      disabled={by < 0 ? value !== null && age <= AGE_MIN : age >= AGE_MAX}
      onClick={() => set(value === null ? AGE_MIN : age + by)}
      className={cn(
        'grid size-12 place-items-center rounded-[14px] text-white transition-[transform,opacity] active:scale-[0.92] disabled:opacity-35',
        REST,
        FOCUS,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        className="size-5"
      >
        <path d={path} />
      </svg>
    </button>
  );

  return (
    <div>
      <div className="flex items-center justify-between">
        {nudge(-1, 'One year younger', 'M6 12h12')}
        <span
          aria-hidden="true"
          className={cn(
            'text-[56px] font-semibold leading-none tracking-[-0.05em] tabular-nums transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none',
            dragging && 'scale-[1.2]',
            value === null && 'opacity-30',
          )}
        >
          {age}
        </span>
        {nudge(1, 'One year older', 'M12 6v12M6 12h12')}
      </div>
      <div
        ref={track}
        role="slider"
        tabIndex={0}
        aria-label="Your age"
        aria-valuemin={AGE_MIN}
        aria-valuemax={AGE_MAX}
        aria-valuenow={age}
        aria-valuetext={value === null ? 'Not chosen yet' : `${age} years old`}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          setDragging(true);
          follow(event);
        }}
        onPointerMove={(event) => dragging && follow(event)}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        data-shape=""
        className={cn(
          'relative mt-6 h-14 cursor-grab touch-pan-y select-none rounded-[16px] active:cursor-grabbing',
          REST,
          FOCUS,
        )}
      >
        <span
          data-shape=""
          className={cn('absolute inset-y-0 left-0 rounded-[16px]', LOVE, slide)}
          style={{ width: `calc(${left} + ${THUMB + INSET}px)` }}
        />
        <span aria-hidden="true" className="absolute inset-x-[19px] inset-y-0">
          {[0, 1, 2, 3, 4].map((mark) => (
            <span
              key={mark}
              className="absolute top-1/2 h-3 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/30"
              style={{ left: `${mark * 25}%` }}
            />
          ))}
        </span>
        <span
          data-shape=""
          className={cn(
            'absolute inset-y-1 rounded-[12px] bg-white shadow-[0_2px_10px_rgb(0_0_0_/_0.35)]',
            slide,
          )}
          style={{ left, width: THUMB }}
        />
      </div>
    </div>
  );
}

/** Zones as chips to pick several of. A chosen one fills and ticks without changing size. */
export function ZoneChips({
  zones,
  max,
  busy,
  onToggle,
}: {
  zones: Pick<MatchZone, 'slug' | 'name' | 'joined'>[];
  max: number;
  /** The one being saved, if any. */
  busy?: string | null;
  onToggle: (slug: string) => void;
}) {
  const full = zones.filter((zone) => zone.joined).length >= max;
  return (
    <div role="group" aria-label="Zones" className="flex flex-wrap gap-2.5">
      {zones.map((zone) => (
        <button
          key={zone.slug}
          type="button"
          data-shape=""
          aria-pressed={zone.joined}
          disabled={Boolean(busy) || (full && !zone.joined)}
          onClick={() => onToggle(zone.slug)}
          className={cn(
            'relative h-12 rounded-[14px] px-6 text-[16px] font-medium transition-[transform,opacity,background-color] active:scale-[0.95]',
            zone.joined ? cn(LOVE, 'text-white') : cn(REST, 'text-white/75 hover:bg-white/[0.16]'),
            full && !zone.joined && 'opacity-40',
            busy === zone.slug && 'animate-pulse',
            FOCUS,
          )}
        >
          <Tick shown={zone.joined} className="absolute left-3 top-1/2 size-4 -translate-y-1/2" />
          <span
            className={cn(
              'block transition-transform duration-300 ease-[cubic-bezier(0.3,1.3,0.4,1)] motion-reduce:transition-none',
              zone.joined && 'translate-x-[9px]',
            )}
          >
            {zone.name}
          </span>
        </button>
      ))}
    </div>
  );
}
