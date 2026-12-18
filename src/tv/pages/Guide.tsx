import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/utils';
import { lagosDay, lagosMidnight, lagosTime, runtime } from '../time';
import { useGuide } from '../tvApi';
import { useClock } from '../useOnAir';

const DAYS = 7;

/**
 * The programme guide: a week, one Lagos day at a time.
 */
export function Guide() {
  const days = useMemo(() => {
    const today = lagosMidnight(new Date());
    return Array.from({ length: DAYS }, (_, i) => lagosMidnight(today, i));
  }, []);
  const [index, setIndex] = useState(0);
  const from = days[index];
  const to = useMemo(() => lagosMidnight(from, 1), [from]);
  const guide = useGuide(from, to);
  const now = useClock();

  useEffect(() => {
    document.title = 'Guide · Deck TV';
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 sm:px-6 lg:px-8">
      <header>
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
          Deck TV · Lagos time
        </p>
        <h1 className="mt-2 text-4xl font-medium tracking-[-0.04em]">Guide</h1>
      </header>

      <div
        role="tablist"
        aria-label="Day"
        className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4"
      >
        {days.map((day, i) => (
          <button
            key={day.toISOString()}
            type="button"
            role="tab"
            aria-selected={i === index}
            onClick={() => setIndex(i)}
            className={cn(
              'shrink-0 rounded-full px-4 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] transition-colors',
              i === index ? 'bg-deep text-on-deep' : 'glass-secondary text-muted',
            )}
          >
            {i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : lagosDay(day)}
          </button>
        ))}
      </div>

      <Card className="mt-6 overflow-hidden p-0">
        {guide.isLoading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
        ) : guide.data?.length ? (
          <ol className="divide-y divide-line">
            {guide.data.map((slot) => {
              const live =
                new Date(slot.startsAt).getTime() <= now && new Date(slot.endsAt).getTime() > now;
              const over = new Date(slot.endsAt).getTime() <= now;
              const length =
                (new Date(slot.endsAt).getTime() - new Date(slot.startsAt).getTime()) / 1000;
              return (
                <li
                  key={slot.id}
                  className={cn(
                    'flex gap-5 px-5 py-4',
                    over && 'opacity-50',
                    live && 'bg-surface-2',
                  )}
                >
                  <span className="w-14 shrink-0 font-mono text-[15px] tabular-nums">
                    {lagosTime(slot.startsAt)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[15px] font-medium">
                        {slot.show?.title ?? 'Deck TV'}
                      </span>
                      {live && (
                        <Link
                          to="/"
                          className="shrink-0 rounded-full bg-pop px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-on-pop"
                        >
                          On now
                        </Link>
                      )}
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] text-muted">
                      {[
                        slot.episode?.title,
                        slot.show?.host && `with ${slot.show.host}`,
                        runtime(length),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="p-6 text-sm text-muted">
            Nothing scheduled {index === 0 ? 'for the rest of today' : 'this day'} yet.
          </p>
        )}
      </Card>
    </div>
  );
}
