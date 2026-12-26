import { useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface ChartBar {
  key: string;
  value: number;
  /** Read out in full: "December 2026". */
  name: string;
  /** Under the bar, and its shorter form for a phone. */
  short: string;
  narrow: string;
}

const dateOf = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });

/**
 * Wide bars, one lit.
 *
 * The lit one is the latest. Pointing at, tapping or arrowing to another lights
 * that instead and shows its figure, so the bars carry no numbers of their own. The figure sits above
 * the tallest bar, never over a neighbour.
 */
function BarChart({
  label,
  bars,
  format,
}: {
  label: string;
  bars: ChartBar[];
  format: (value: number) => string;
}) {
  const latest = bars.length - 1;
  const [chosen, setPicked] = useState<number | null>(null);
  const picked = Math.min(chosen ?? latest, latest);
  const row = useRef<HTMLDivElement>(null);
  const top = Math.max(1, ...bars.map((bar) => bar.value));
  const crowded = bars.length > 14;
  /* About seven labels fit under a crowded row, counted back from the latest. */
  const every = crowded ? Math.ceil(bars.length / 7) : 1;

  const step = (index: number) => {
    const next = Math.max(0, Math.min(latest, index));
    setPicked(next);
    row.current?.querySelectorAll('button')[next]?.focus();
  };

  return (
    <div
      ref={row}
      role="group"
      aria-label={label}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setPicked(null)}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') step(picked + 1);
        else if (event.key === 'ArrowLeft') step(picked - 1);
        else if (event.key === 'Home') step(0);
        else if (event.key === 'End') step(latest);
        else return;
        event.preventDefault();
      }}
      className={cn('flex', crowded ? 'gap-0.5 sm:gap-1' : 'gap-1 sm:gap-1.5')}
    >
      {bars.map((bar, index) => {
        const on = index === picked;
        return (
          <button
            key={bar.key}
            type="button"
            tabIndex={on ? 0 : -1}
            aria-label={`${bar.name}: ${format(bar.value)}`}
            aria-pressed={on}
            onPointerEnter={() => setPicked(index)}
            onFocus={() => setPicked(index)}
            onClick={() => setPicked(index)}
            className="group min-w-0 flex-1 rounded-xl outline-offset-2"
          >
            <span className="relative flex h-56 items-end pt-9 sm:h-64">
              <span
                className={cn(
                  'relative block min-h-1.5 w-full rounded-md',
                  !crowded && 'sm:rounded-2xl',
                  on
                    ? 'admin-fill-orange'
                    : 'border border-[#474747] bg-[#282828] group-hover:bg-[#303030]',
                )}
                style={{ height: `${(bar.value / top) * 100}%` }}
              />
              {on && (
                <span
                  className={cn(
                    'absolute top-0 whitespace-nowrap rounded-lg bg-surface-2 px-2 py-1 font-mono text-[12px] text-body tabular-nums',
                    /* Held inside the card at either end. */
                    index < bars.length / 4
                      ? 'left-0'
                      : index > latest - bars.length / 4
                        ? 'right-0'
                        : 'left-1/2 -translate-x-1/2',
                  )}
                >
                  {format(bar.value)}
                  {crowded && <span className="text-muted"> · {bar.short}</span>}
                </span>
              )}
            </span>
            <span
              className={cn(
                'mt-3 block h-4 whitespace-nowrap font-mono text-[11px] uppercase sm:text-[12px]',
                on ? 'text-body' : 'text-muted',
                crowded && 'flex justify-center',
              )}
            >
              {(latest - index) % every === 0 && (
                <>
                  <span className="sm:hidden">{bar.narrow}</span>
                  <span className="max-sm:hidden">{bar.short}</span>
                </>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function MonthlyChart({
  label,
  months,
  values,
  format,
}: {
  label: string;
  /** 'YYYY-MM' */
  months: string[];
  values: number[];
  format: (value: number) => string;
}) {
  return (
    <BarChart
      label={label}
      format={format}
      bars={months.map((month, index) => ({
        key: month,
        value: values[index],
        name: dateOf(`${month}-01`, { month: 'long', year: 'numeric' }),
        short: dateOf(`${month}-01`, { month: 'short' }).slice(0, 3),
        narrow: dateOf(`${month}-01`, { month: 'narrow' }),
      }))}
    />
  );
}

export function DailyChart({
  label,
  days,
  values,
  format,
}: {
  label: string;
  /** 'YYYY-MM-DD' */
  days: string[];
  values: number[];
  format: (value: number) => string;
}) {
  return (
    <BarChart
      label={label}
      format={format}
      bars={days.map((day, index) => ({
        key: day,
        value: values[index],
        name: dateOf(day, { weekday: 'long', day: 'numeric', month: 'long' }),
        short: dateOf(day, { day: 'numeric', month: 'short' }).slice(0, 6),
        narrow: dateOf(day, { day: 'numeric' }),
      }))}
    />
  );
}
