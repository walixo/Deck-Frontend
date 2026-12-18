import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/utils';
import { Player } from '../Player';
import { useClock, useOnAir } from '../useOnAir';
import { lagosDay, lagosMidnight, lagosTime } from '../time';
import { useGuide, type TvSlot } from '../tvApi';

/**
 * The channel: the picture, what is on, and what comes after it.
 */
export function Watch() {
  const { now, skew, error } = useOnAir();
  const airing = now?.airing ?? null;
  const slot = now?.slot ?? null;

  /* Fixed for the visit, so the guide query key does not change every render. */
  const [from, to] = useMemo(() => {
    const start = new Date();
    return [start, lagosMidnight(start, 2)];
  }, []);
  const later = useGuide(from, to);
  const clock = useClock();
  /* "Up next" already has its own card above. */
  const upcoming = (later.data ?? []).filter(
    (s) => new Date(s.startsAt).getTime() > clock && s.id !== slot?.id && s.id !== now?.next?.id,
  );

  const title = slot?.show?.title ?? airing?.episode.show?.title ?? 'Deck TV';
  const subtitle =
    airing?.kind === 'programme'
      ? airing.episode.title
      : slot
        ? 'Starting shortly'
        : airing
          ? airing.episode.title
          : 'Off air';

  useEffect(() => {
    document.title = title === 'Deck TV' ? 'Deck TV' : `${title} · Deck TV`;
  }, [title]);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label="On air" className="min-w-0">
          {now ? (
            <Player airing={airing} skew={skew} offAirUntil={now.next?.startsAt ?? null} />
          ) : (
            <Skeleton className="aspect-video w-full rounded-[28px]" />
          )}

          {error && (
            <p className="mt-3 text-sm text-danger">
              Can’t reach Deck TV right now — trying again.
            </p>
          )}

          <div className="mt-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
              {slot
                ? `${lagosTime(slot.startsAt)}–${lagosTime(slot.endsAt)} · Lagos`
                : airing
                  ? 'Between programmes'
                  : now
                    ? 'Nothing scheduled'
                    : ' '}
            </p>
            <h1 className="mt-2 text-3xl font-medium tracking-[-0.04em] sm:text-4xl">{title}</h1>
            <p className="mt-1 text-lg text-muted">{subtitle}</p>
            {slot?.show?.host && <p className="mt-3 text-sm text-muted">With {slot.show.host}</p>}
            {airing?.kind === 'programme' && airing.episode.description && (
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-pretty">
                {airing.episode.description}
              </p>
            )}
          </div>
        </section>

        <aside aria-label="Coming up" className="space-y-4">
          {now?.next && <NextCard slot={now.next} />}

          <Card className="p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                Later
              </h2>
              <Link to="/guide" className="text-[13px] font-medium text-accent hover:underline">
                Full guide
              </Link>
            </div>
            {later.isLoading ? (
              <div className="mt-4 space-y-3">
                <Skeleton className="h-10" />
                <Skeleton className="h-10" />
              </div>
            ) : upcoming.length ? (
              <ol className="mt-3 divide-y divide-line">
                {upcoming.slice(0, 8).map((s) => (
                  <li key={s.id} className="flex gap-4 py-3">
                    <span className="w-12 shrink-0 font-mono text-[13px] tabular-nums text-muted">
                      {lagosTime(s.startsAt)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] font-medium">
                        {s.show?.title ?? 'Deck TV'}
                      </span>
                      <span className="block truncate text-[12px] text-muted">
                        {lagosDay(s.startsAt)}
                        {s.episode ? ` · ${s.episode.title}` : ''}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-3 text-sm text-muted">Nothing else scheduled yet.</p>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}

function NextCard({ slot }: { slot: TvSlot }) {
  return (
    <Card className={cn('overflow-hidden p-0')}>
      {slot.episode?.thumbnailUrl && (
        <img
          src={slot.episode.thumbnailUrl}
          alt=""
          className="aspect-video w-full object-cover"
          loading="lazy"
        />
      )}
      <div className="p-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
          Up next · {lagosTime(slot.startsAt)}
        </p>
        <p className="mt-2 text-lg font-medium tracking-[-0.02em]">
          {slot.show?.title ?? 'Deck TV'}
        </p>
        {slot.episode && <p className="text-sm text-muted">{slot.episode.title}</p>}
      </div>
    </Card>
  );
}
