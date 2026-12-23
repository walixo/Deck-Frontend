import { useEffect, useId, useState } from 'react';
import { cn } from '@/lib/utils';
import { naira } from '../credit';
import {
  matchApi,
  type MatchSpendGroup,
  type MatchSpending,
  type MatchSpendPeriod,
} from '../matchApi';
import { CARD, LABEL } from '../styles';

/**
 * Usage: the Wallet's usage card, folded or open. Folded, it keeps one line
 * — what was spent — and the footer, so "Running low · Top up" never hides. The total for a period,
 * split by what it bought — hover a segment or a row to pick it out — a bar
 * per night, the calls and matches it came with, and how much is left.
 */

const PERIODS: { id: MatchSpendPeriod; name: string }[] = [
  { id: 'month', name: 'This month' },
  { id: 'last', name: 'Last month' },
  { id: 'week', name: '7 days' },
];

const GROUPS: Record<MatchSpendGroup, { name: string; color: string }> = {
  calls: { name: 'Extra time', color: '#ff5c8a' },
  companion: { name: 'AI calls', color: '#7a98ff' },
  gifts: { name: 'Gifts', color: '#ff9db5' },
  plus: { name: 'Match+', color: '#b77cff' },
  nights: { name: 'Themed nights', color: '#8a7f8f' },
};

/** Under this, the footer says credit is running low. */
const LOW_MINOR = 500_00;

/* Open or folded, remembered on this device. */
const FOLD_KEY = 'match:usage-open';
const startsOpen = () => {
  try {
    return localStorage.getItem(FOLD_KEY) !== '0';
  } catch {
    return true;
  }
};

const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export function SpendingCard({ onTopUp }: { onTopUp: () => void }) {
  const [period, setPeriod] = useState<MatchSpendPeriod>('month');
  const [data, setData] = useState<MatchSpending | null>(null);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<MatchSpendGroup | null>(null);
  const [night, setNight] = useState<number | null>(null);
  const [open, setOpen] = useState(startsOpen);
  const bodyId = useId();
  const toggle = () => {
    const next = !open;
    setOpen(next);
    try {
      localStorage.setItem(FOLD_KEY, next ? '1' : '0');
    } catch {
      /* Private mode: it just won't be remembered. */
    }
  };

  useEffect(() => {
    let live = true;
    matchApi
      .spending(period)
      .then((next) => {
        if (!live) return;
        setData(next);
        setFailed(false);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [period]);

  if (failed && !data) return null;
  if (!data) return <section className={cn(CARD, 'h-[420px] animate-pulse')} aria-hidden />;

  const groups = data.groups.filter((entry) => entry.minor > 0);
  const total = data.spentMinor + data.creditMinor;
  const used = pct(data.spentMinor, total);
  const peak = Math.max(1, ...data.nights.map((entry) => entry.minor));
  const low = data.creditMinor < LOW_MINOR;
  const plusDays = data.plusDaysLeft;
  const shown = night !== null ? data.nights[night] : null;
  const pickedGroup = picked ? data.groups.find((entry) => entry.group === picked) : null;

  return (
    <section className="overflow-hidden rounded-[24px] border border-white/12 bg-white/[0.03]">
      <div className={cn(CARD, 'rounded-[24px] border-0 border-b border-white/10')}>
        {/* Title, which folds the card, and the period */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <button
            type="button"
            onClick={toggle}
            aria-expanded={open}
            aria-controls={bodyId}
            className="group flex items-start gap-2.5 text-left"
          >
            <svg
              viewBox="0 0 16 16"
              aria-hidden
              className={cn(
                'mt-[3px] size-4 shrink-0 text-white/50 transition-transform duration-200 group-hover:text-white/80',
                open && 'rotate-90',
              )}
            >
              <path
                d="M6 3.5 10.5 8 6 12.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>
              <span className="block text-[15px] font-semibold">Usage</span>
              <span className="mt-0.5 block text-[13px] text-white/50">
                {open
                  ? plusDays !== null
                    ? `Match+ · renews in ${plusDays} ${plusDays === 1 ? 'day' : 'days'}`
                    : 'Pay as you go'
                  : `${naira(data.spentMinor)} spent · ${PERIODS.find((entry) => entry.id === period)!.name.toLowerCase()}`}
              </span>
            </span>
          </button>
          <div
            hidden={!open}
            role="radiogroup"
            aria-label="Period"
            className="flex rounded-full border border-white/10 bg-white/[0.05] p-0.5"
          >
            {PERIODS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="radio"
                aria-checked={period === entry.id}
                onClick={() => setPeriod(entry.id)}
                className={cn(
                  'rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors',
                  period === entry.id
                    ? 'bg-white/[0.14] text-white'
                    : 'text-white/55 hover:text-white/80',
                )}
              >
                {entry.name}
              </button>
            ))}
          </div>
        </div>

        {/* Everything below folds away; the footer stays. */}
        <div
          id={bodyId}
          className={cn(
            'grid transition-[grid-template-rows,opacity] duration-300 ease-out',
            open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
          )}
          inert={!open}
        >
          <div className="min-h-0 overflow-hidden">
            {/* Total, and the bar split by what it bought */}
            <div className="relative mt-5 flex items-end justify-between gap-3">
              <p className="tabular-nums">
                <span className="text-[34px] font-bold tracking-[-0.04em]">
                  {naira(data.spentMinor)}
                </span>{' '}
                <span className="text-[14px] text-white/50">spent</span>
              </p>
              <p className="pb-1.5 text-[14px] font-semibold tabular-nums">
                {low && (
                  <span className="mr-1.5 inline-block size-2 rounded-full bg-[#ffb454] align-middle shadow-[0_0_8px_#ffb454]" />
                )}
                {used}%
              </p>
              {pickedGroup && (
                <div className="pointer-events-none absolute -top-3 right-14 rounded-[12px] border border-white/12 bg-[#221c25] px-3 py-2 text-[12px] shadow-[0_12px_30px_rgb(0_0_0_/_0.4)]">
                  <p className="flex items-center gap-1.5 text-white/60">
                    <span
                      className="size-2 rounded-[3px]"
                      style={{ background: GROUPS[pickedGroup.group].color }}
                    />
                    {GROUPS[pickedGroup.group].name}
                  </p>
                  <p className="mt-0.5 font-semibold tabular-nums">
                    {naira(pickedGroup.minor)}{' '}
                    <span className="font-normal text-white/50">
                      · {pct(pickedGroup.minor, data.spentMinor)}%
                    </span>
                  </p>
                </div>
              )}
            </div>
            <div
              className="mt-3 flex h-2.5 gap-[3px] overflow-hidden rounded-full bg-white/[0.07]"
              onMouseLeave={() => setPicked(null)}
            >
              {groups.map((entry) => (
                <span
                  key={entry.group}
                  onMouseEnter={() => setPicked(entry.group)}
                  className="h-full transition-opacity first:rounded-l-full"
                  style={{
                    width: `${(entry.minor / Math.max(1, total)) * 100}%`,
                    background: GROUPS[entry.group].color,
                    opacity: picked && picked !== entry.group ? 0.3 : 1,
                  }}
                />
              ))}
            </div>

            {/* The same split as rows */}
            {data.spentMinor > 0 ? (
              <ul className="mt-4 space-y-0.5" onMouseLeave={() => setPicked(null)}>
                {data.groups.map((entry) => (
                  <li
                    key={entry.group}
                    onMouseEnter={() => entry.minor > 0 && setPicked(entry.group)}
                    className={cn(
                      '-mx-2 flex items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-[14px] transition-[background-color,opacity]',
                      picked === entry.group && 'bg-white/[0.06]',
                      picked && picked !== entry.group && 'opacity-45',
                      entry.minor === 0 && 'opacity-40',
                    )}
                  >
                    <span
                      className="size-2 shrink-0 rounded-[3px]"
                      style={{ background: GROUPS[entry.group].color }}
                    />
                    <span className="flex-1 text-white/80">{GROUPS[entry.group].name}</span>
                    <span className="font-semibold tabular-nums">{naira(entry.minor)}</span>
                    <span className="w-10 text-right tabular-nums text-white/45">
                      {pct(entry.minor, data.spentMinor)}%
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-[14px] text-white/50">
                Nothing spent{' '}
                {period === 'week'
                  ? 'in the past 7 days'
                  : period === 'last'
                    ? 'last month'
                    : 'this month'}
                . The first two minutes of every call are free.
              </p>
            )}

            {/* A bar per night */}
            <div className="mt-5 flex items-baseline justify-between text-[12px]">
              <span className="text-white/50">
                {shown
                  ? new Date(`${shown.day}T12:00:00`).toLocaleDateString('en-GB', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                    })
                  : 'Per night'}
              </span>
              <span className="text-white/50">
                {shown ? (
                  <b className="font-semibold text-white tabular-nums">{naira(shown.minor)}</b>
                ) : (
                  <>
                    Avg{' '}
                    <b className="font-semibold text-white tabular-nums">{naira(data.avgMinor)}</b>{' '}
                    / night
                  </>
                )}
              </span>
            </div>
            <div
              className="mt-2 flex h-12 items-end gap-[3px]"
              onMouseLeave={() => setNight(null)}
              aria-hidden
            >
              {data.nights.map((entry, index) => (
                <span
                  key={entry.day}
                  onMouseEnter={() => !entry.future && setNight(index)}
                  className={cn(
                    'flex-1 rounded-[3px] transition-colors',
                    entry.future
                      ? 'h-[3px] bg-white/[0.08]'
                      : night === index
                        ? 'bg-[#ff5c8a]'
                        : entry.minor
                          ? 'bg-white/[0.22] hover:bg-white/40'
                          : 'h-[3px] bg-white/[0.12]',
                  )}
                  style={
                    !entry.future && entry.minor
                      ? { height: `${Math.max(12, (entry.minor / peak) * 100)}%` }
                      : undefined
                  }
                />
              ))}
            </div>

            {/* What it came with */}
            <div className="mt-5 grid grid-cols-3 gap-4 border-t border-white/10 pt-4">
              {[
                ['Calls', data.calls],
                ['Matches', data.matches],
                ['Streak', `${data.streak} ${data.streak === 1 ? 'night' : 'nights'}`],
              ].map(([name, value]) => (
                <div key={name as string}>
                  <p className={cn(LABEL, 'text-[10px]')}>{name}</p>
                  <p className="mt-1 text-[15px] font-semibold tabular-nums">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* How much is left: shown folded or open */}
      <div className="flex items-center justify-between gap-3 px-5 py-3">
        <p className="text-[13px] text-white/65">
          {low ? (
            <>
              <span className="mr-1.5 inline-block size-2 rounded-full bg-[#ffb454] align-middle" />
              Running low · {naira(data.creditMinor)} left
            </>
          ) : (
            `${naira(data.creditMinor)} left`
          )}
        </p>
        <button
          type="button"
          onClick={onTopUp}
          className={cn(
            'rounded-full px-4 py-2 text-[13px] font-semibold transition-[transform,filter] active:scale-[0.96]',
            low
              ? 'bg-[linear-gradient(120deg,#ff5c8a,#ff7a8f_45%,#b77cff)] text-white'
              : 'border border-white/12 bg-white/[0.07] text-white hover:bg-white/[0.12]',
          )}
        >
          Top up
        </button>
      </div>
    </section>
  );
}
