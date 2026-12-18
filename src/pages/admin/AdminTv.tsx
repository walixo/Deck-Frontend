import { useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { SectionSkeleton } from '@/components/ui/Skeleton';
import { ErrorState, InlineAlert } from '@/components/ui/States';
import { tvUrl } from '@/lib/siblings';
import { cn } from '@/lib/utils';
import { lagosDay, lagosTime, runtime, WEEKDAYS } from '@/tv/time';
import { tusUpload } from '@/tv/tus';
import {
  useCreateEpisode,
  useCreateShow,
  useCreateSlot,
  useDeleteEpisode,
  useDeleteShow,
  useDeleteSlot,
  useDeleteTemplate,
  useRefreshEpisode,
  useSaveTemplate,
  useTvAdmin,
  useTvSlots,
  useUpdateEpisode,
  type AdminEpisode,
  type AdminOverview,
  type EpisodeStatus,
} from '@/tv/tvApi';

/**
 * Deck TV, for staff: the shows, their episodes, the regular weekly grid, and
 * the concrete schedule it produces.
 *
 * The grid is the normal way to programme the channel — "Launch Night,
 * weekdays at 20:00, an hour" — and a background job turns it into airings two
 * weeks ahead, choosing each one's episode a day before it airs. One-off
 * bookings sit on top of the grid for anything special. All times are Lagos.
 */
export function AdminTv() {
  const overview = useTvAdmin();

  if (overview.isLoading) return <SectionSkeleton />;
  if (overview.error || !overview.data) {
    return (
      <ErrorState
        message={overview.error?.message ?? 'Could not load Deck TV'}
        onRetry={() => void overview.refetch()}
      />
    );
  }
  const data = overview.data;

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display-tight text-3xl">Deck TV</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted text-pretty">
            Shows, episodes and the schedule. Viewers join whatever is on at the right point, so
            everyone watching sees the same moment. All times are Lagos.
          </p>
        </div>
        <a
          href={tvUrl()}
          className="glass-secondary px-4 py-2 font-mono text-[11px] uppercase tracking-[0.12em]"
        >
          Open Deck TV
        </a>
      </header>

      {!data.streamConfigured && (
        <InlineAlert>
          Cloudflare Stream is not set up on the server, so episodes can only be added by link. Set
          CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_STREAM_API_TOKEN to upload files.
        </InlineAlert>
      )}

      <Shows data={data} />
      <Episodes data={data} />
      <Grid data={data} />
      <Schedule data={data} />
    </div>
  );
}

/* ----------------------------------------------------------------- shows -- */

function Shows({ data }: { data: AdminOverview }) {
  const create = useCreateShow();
  const remove = useDeleteShow();
  const [title, setTitle] = useState('');
  const [host, setHost] = useState('');
  const [description, setDescription] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate(
      { title, host, description },
      {
        onSuccess: () => {
          setTitle('');
          setHost('');
          setDescription('');
        },
      },
    );
  };

  return (
    <Card className="space-y-5 p-6">
      <h2 className="text-lg font-medium">Shows</h2>
      {data.shows.length > 0 && (
        <ul className="divide-y divide-line">
          {data.shows.map((show) => (
            <li key={show.id} className="flex items-center justify-between gap-4 py-3">
              <span className="min-w-0">
                <span className="block font-medium">{show.title}</span>
                <span className="block truncate text-[13px] text-muted">
                  {[show.host && `with ${show.host}`, show.description]
                    .filter(Boolean)
                    .join(' · ') || '—'}
                </span>
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  window.confirm(`Delete ${show.title}? Its regular slots go with it.`) &&
                  remove.mutate(show.id)
                }
              >
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}
      {remove.error && <InlineAlert>{remove.error.message}</InlineAlert>}
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Input label="New show" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <Input label="Host" value={host} onChange={(e) => setHost(e.target.value)} />
        <div className="sm:col-span-2">
          <Textarea
            label="Description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        {create.error && (
          <div className="sm:col-span-2">
            <InlineAlert>{create.error.message}</InlineAlert>
          </div>
        )}
        <div>
          <Button type="submit" loading={create.isPending}>
            Add show
          </Button>
        </div>
      </form>
    </Card>
  );
}

/* -------------------------------------------------------------- episodes -- */

const STATUS: Record<EpisodeStatus, string> = {
  uploading: 'Uploading',
  processing: 'Encoding',
  ready: 'Ready',
  error: 'Failed',
};

type Method = 'upload' | 'copy' | 'url';

/**
 * A linked video's length, read the way the player will read it. Whole
 * seconds, rounded down: moving on a fraction early beats a blank gap.
 */
function probeLength(url: string): Promise<number | null> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    const done = (length: number | null) => {
      clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      resolve(length);
    };
    const timer = setTimeout(() => done(null), 10_000);
    video.muted = true;
    video.preload = 'metadata';
    video.onloadedmetadata = () =>
      done(Number.isFinite(video.duration) ? Math.floor(video.duration) : null);
    video.onerror = () => done(null);
    video.src = url;
  });
}

function Episodes({ data }: { data: AdminOverview }) {
  const create = useCreateEpisode();
  const update = useUpdateEpisode();
  const refresh = useRefreshEpisode();
  const remove = useDeleteEpisode();

  const [method, setMethod] = useState<Method>(data.streamConfigured ? 'upload' : 'url');
  const [show, setShow] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [seconds, setSeconds] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [problem, setProblem] = useState('');

  const showName = (id: string | null) => data.shows.find((s) => s.id === id)?.title;
  const filler = show === 'filler';

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setProblem('');
    const common = {
      show: filler || !show ? null : show,
      filler,
      title,
      description,
    };
    try {
      if (method === 'upload') {
        if (!file) return setProblem('Choose a video file');
        const { uploadUrl } = await create.mutateAsync({
          ...common,
          method: 'upload',
          sizeBytes: file.size,
        });
        if (!uploadUrl) throw new Error('No upload URL came back');
        setProgress(0);
        await tusUpload(uploadUrl, file, setProgress);
      } else if (method === 'copy') {
        await create.mutateAsync({ ...common, method: 'copy', url });
      } else {
        await create.mutateAsync({
          ...common,
          method: 'url',
          url,
          durationSec: Math.floor(Number(seconds)),
        });
      }
      setTitle('');
      setDescription('');
      setFile(null);
      setUrl('');
      setSeconds('');
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setProgress(null);
    }
  };

  const methods: { value: Method; label: string; note: string }[] = [
    { value: 'upload', label: 'Upload a file', note: 'Sent straight to Cloudflare Stream' },
    { value: 'copy', label: 'Import a link', note: 'Cloudflare fetches and encodes it' },
    { value: 'url', label: 'Play a link', note: 'An .m3u8 or .mp4 hosted elsewhere' },
  ];

  return (
    <Card className="space-y-5 p-6">
      <div>
        <h2 className="text-lg font-medium">Episodes</h2>
        <p className="mt-1 text-sm text-muted">
          Filler plays on a loop between programmes — station idents, trailers, reels.
        </p>
      </div>

      <form onSubmit={(e) => void submit(e)} className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="How to add it">
          {methods.map((m) => {
            const off = m.value !== 'url' && !data.streamConfigured;
            return (
              <button
                key={m.value}
                type="button"
                role="radio"
                aria-checked={method === m.value}
                disabled={off}
                onClick={() => setMethod(m.value)}
                className={cn(
                  'rounded-slab border p-3 text-left transition-colors disabled:opacity-40',
                  method === m.value
                    ? 'border-edge bg-surface-2'
                    : 'border-line hover:bg-surface-2',
                )}
              >
                <span className="block text-[14px] font-medium">{m.label}</span>
                <span className="block text-[12px] text-muted">{m.note}</span>
              </button>
            );
          })}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Show"
            value={show}
            onChange={(e) => setShow(e.target.value)}
            options={[
              { value: '', label: 'Choose a show' },
              ...data.shows.map((s) => ({ value: s.id, label: s.title })),
              { value: 'filler', label: 'Filler (between programmes)' },
            ]}
            required
          />
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          {method === 'upload' ? (
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-[13px] font-medium">Video file</label>
              <input
                type="file"
                accept="video/*"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-surface-2 file:px-4 file:py-2 file:font-mono file:text-[11px] file:uppercase file:tracking-[0.12em]"
              />
            </div>
          ) : (
            <Input
              label="Video link"
              type="url"
              placeholder="https://"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onBlur={() => {
                if (method !== 'url' || !url) return;
                void probeLength(url).then((length) => length && setSeconds(String(length)));
              }}
              required
            />
          )}
          {method === 'url' && (
            <Input
              label="Length in seconds"
              type="number"
              min={5}
              step={1}
              value={seconds}
              onChange={(e) => setSeconds(e.target.value)}
              hint="Read from the video when it can be; the schedule uses it to know when it ends"
              required
            />
          )}
          <div className="sm:col-span-2">
            <Textarea
              label="Description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>

        {progress !== null && (
          <div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full bg-pop transition-[width]"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            <p className="mt-1 font-mono text-[11px] text-muted">
              Uploading {Math.round(progress * 100)}% — keep this tab open
            </p>
          </div>
        )}
        {problem && <InlineAlert>{problem}</InlineAlert>}
        <Button type="submit" loading={create.isPending || progress !== null}>
          Add episode
        </Button>
      </form>

      {data.episodes.length > 0 && (
        <ul className="divide-y divide-line">
          {data.episodes.map((episode) => (
            <EpisodeRow
              key={episode.id}
              episode={episode}
              showName={episode.filler ? 'Filler' : (showName(episode.show) ?? 'No show')}
              onRefresh={() => refresh.mutate(episode.id)}
              onDelete={() =>
                window.confirm(`Delete ${episode.title}? Its video is deleted too.`) &&
                remove.mutate(episode.id)
              }
              onFiller={(on) => update.mutate({ id: episode.id, filler: on })}
            />
          ))}
        </ul>
      )}
      {remove.error && <InlineAlert>{remove.error.message}</InlineAlert>}
    </Card>
  );
}

function EpisodeRow({
  episode,
  showName,
  onRefresh,
  onDelete,
  onFiller,
}: {
  episode: AdminEpisode;
  showName: string;
  onRefresh: () => void;
  onDelete: () => void;
  onFiller: (on: boolean) => void;
}) {
  const pending = episode.status === 'uploading' || episode.status === 'processing';
  return (
    <li className="flex flex-wrap items-center gap-4 py-3">
      <div className="aspect-video w-24 shrink-0 overflow-hidden rounded-lg bg-surface-2">
        {episode.thumbnailUrl && (
          <img
            src={episode.thumbnailUrl}
            alt=""
            className="size-full object-cover"
            loading="lazy"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{episode.title}</p>
        <p className="text-[13px] text-muted">
          {showName}
          {episode.durationSec > 0 && ` · ${runtime(episode.durationSec)}`}
          {episode.source === 'url' && ' · link'}
        </p>
        {episode.error && <p className="text-[12px] text-danger">{episode.error}</p>}
      </div>
      <span
        className={cn(
          'rounded-full px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em]',
          episode.status === 'ready' && 'bg-success/15 text-body',
          pending && 'bg-surface-2 text-muted',
          episode.status === 'error' && 'bg-danger/15 text-danger',
        )}
      >
        {STATUS[episode.status]}
      </span>
      <label className="flex items-center gap-2 text-[12px] text-muted">
        <input
          type="checkbox"
          checked={episode.filler}
          onChange={(e) => onFiller(e.target.checked)}
        />
        Filler
      </label>
      {pending && episode.source === 'stream' && (
        <Button variant="ghost" size="sm" onClick={onRefresh}>
          Check
        </Button>
      )}
      <Button variant="ghost" size="sm" onClick={onDelete}>
        Delete
      </Button>
    </li>
  );
}

/* ------------------------------------------------------------- the grid -- */

function Grid({ data }: { data: AdminOverview }) {
  const save = useSaveTemplate();
  const remove = useDeleteTemplate();
  const [show, setShow] = useState('');
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [time, setTime] = useState('20:00');
  const [length, setLength] = useState('60');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate({ show, weekdays: days, time, durationMin: Number(length), active: true });
  };

  const showName = (id: string) => data.shows.find((s) => s.id === id)?.title ?? 'Removed show';
  const dayList = (weekdays: number[]) =>
    weekdays.length === 7 ? 'Every day' : weekdays.map((d) => WEEKDAYS[d]).join(', ');

  return (
    <Card className="space-y-5 p-6">
      <div>
        <h2 className="text-lg font-medium">Weekly grid</h2>
        <p className="mt-1 text-sm text-muted">
          The regular programming. Airings are scheduled two weeks ahead, and each one picks the
          show’s least-aired ready episode a day before.
        </p>
      </div>

      {data.templates.length > 0 && (
        <ul className="divide-y divide-line">
          {data.templates.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-4 py-3">
              <span>
                <span className="font-mono tabular-nums">{t.time}</span>{' '}
                <span className="font-medium">{showName(t.show)}</span>
                <span className="block text-[13px] text-muted">
                  {dayList(t.weekdays)} · {t.durationMin} min
                </span>
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  window.confirm('Remove this regular slot and its future airings?') &&
                  remove.mutate(t.id)
                }
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Select
            label="Show"
            value={show}
            onChange={(e) => setShow(e.target.value)}
            options={[
              { value: '', label: 'Choose a show' },
              ...data.shows.map((s) => ({ value: s.id, label: s.title })),
            ]}
            required
          />
          <Input
            label="Starts (Lagos)"
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            required
          />
          <Input
            label="Length (minutes)"
            type="number"
            min={5}
            max={360}
            value={length}
            onChange={(e) => setLength(e.target.value)}
            required
          />
        </div>
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium">Days</legend>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((label, day) => {
              const on = days.includes(day);
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setDays(on ? days.filter((d) => d !== day) : [...days, day])}
                  className={cn(
                    'rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em]',
                    on ? 'bg-deep text-on-deep' : 'glass-secondary text-muted',
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </fieldset>
        {(save.error || remove.error) && (
          <InlineAlert>{(save.error ?? remove.error)?.message}</InlineAlert>
        )}
        <Button type="submit" loading={save.isPending} disabled={!days.length}>
          Add to the grid
        </Button>
      </form>
    </Card>
  );
}

/* ------------------------------------------------------------- schedule -- */

/** A `datetime-local` value read as Lagos time (UTC+1, no daylight saving). */
const fromLagosInput = (value: string): string =>
  new Date(new Date(`${value}:00Z`).getTime() - 60 * 60 * 1000).toISOString();

function Schedule({ data }: { data: AdminOverview }) {
  const slots = useTvSlots(7);
  const book = useCreateSlot();
  const remove = useDeleteSlot();
  const [episode, setEpisode] = useState('');
  const [when, setWhen] = useState('');

  const episodes = useMemo(
    () => data.episodes.filter((e) => !e.filler && e.status === 'ready'),
    [data.episodes],
  );
  const showName = (id: string | null) => data.shows.find((s) => s.id === id)?.title;
  const episodeName = (id: string | null) => data.episodes.find((e) => e.id === id)?.title;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    book.mutate({ episode, startsAt: fromLagosInput(when) }, { onSuccess: () => setWhen('') });
  };

  /* Grouped by Lagos day. */
  const byDay = new Map<string, NonNullable<typeof slots.data>>();
  for (const slot of slots.data ?? []) {
    const day = lagosDay(slot.startsAt);
    byDay.set(day, [...(byDay.get(day) ?? []), slot]);
  }

  return (
    <Card className="space-y-5 p-6">
      <div>
        <h2 className="text-lg font-medium">Next seven days</h2>
        <p className="mt-1 text-sm text-muted">
          Everything that will air. Book a one-off below; it can’t overlap anything already on.
        </p>
      </div>

      {slots.isLoading ? (
        <SectionSkeleton />
      ) : byDay.size ? (
        <div className="space-y-5">
          {[...byDay.entries()].map(([day, list]) => (
            <section key={day}>
              <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                {day}
              </h3>
              <ul className="mt-2 divide-y divide-line">
                {list.map((slot) => (
                  <li key={slot.id} className="flex items-center justify-between gap-4 py-2.5">
                    <span className="min-w-0">
                      <span className="font-mono tabular-nums">
                        {lagosTime(slot.startsAt)}–{lagosTime(slot.endsAt)}
                      </span>{' '}
                      <span className="font-medium">{showName(slot.show) ?? 'Deck TV'}</span>
                      <span className="block truncate text-[13px] text-muted">
                        {episodeName(slot.episode) ?? 'Episode chosen a day ahead'}
                        {slot.fromGrid ? ' · grid' : ' · one-off'}
                      </span>
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        window.confirm('Take this airing off the schedule?') &&
                        remove.mutate(slot.id)
                      }
                    >
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">Nothing scheduled. Add shows to the weekly grid above.</p>
      )}

      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Select
          label="Episode"
          value={episode}
          onChange={(e) => setEpisode(e.target.value)}
          options={[
            { value: '', label: 'Choose a ready episode' },
            ...episodes.map((e) => ({
              value: e.id,
              label: `${showName(e.show) ?? 'No show'}: ${e.title}`,
            })),
          ]}
          required
        />
        <Input
          label="Starts (Lagos)"
          type="datetime-local"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          required
        />
        <Button type="submit" loading={book.isPending}>
          Book
        </Button>
      </form>
      {(book.error || remove.error) && (
        <InlineAlert>{(book.error ?? remove.error)?.message}</InlineAlert>
      )}
    </Card>
  );
}
