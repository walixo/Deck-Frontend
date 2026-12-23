import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/Field';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/States';
import {
  useMatchAction,
  useMatchAiBlocks,
  useMatchBrandAction,
  useMatchBrandCards,
  useMatchGiftCardAction,
  useMatchGiftCards,
  useMatchMoneyAction,
  useMatchNights,
  useMatchQuality,
  useMatchReports,
  useMatchRevenue,
  useMatchSectionRequests,
  useMatchStats,
  useMatchVerifications,
  type MatchGiftCardCodes,
  type MatchPerson,
  type MatchQualitySide,
  type MatchRates,
} from '@/hooks/useMatchAdmin';
import { relativeTime } from '@/lib/utils';

/**
 * Match, for staff — match.onedeck.africa.
 *
 * Four numbers say whether it is working: calls a day (are people getting
 * matched), average wait by side (is one side waiting too long), share rate
 * (do people like who they meet) and report rate (is it safe). Below them,
 * the people reported — grouped, with their history — and anyone who asked
 * to switch section.
 */

const REASONS: Record<string, string> = {
  abusive: 'Rude or abusive',
  sexual: 'Sexual or explicit',
  underage: 'Seems under 18',
  spam: 'Spam or scam',
  other: 'Something else',
};

const percent = (value: number | null) => (value === null ? '—' : `${Math.round(value * 100)}%`);
const seconds = (value: number | null) =>
  value === null ? '—' : value < 60 ? `${value}s` : `${Math.floor(value / 60)}m ${value % 60}s`;
const naira = (minor: number) => `₦${(minor / 100).toLocaleString('en-NG')}`;
const KINDS: Record<string, string> = {
  minute: 'Extra minutes',
  gift: 'Gifts',
  entry: 'Themed nights',
  badge: 'Verified badges',
  plus: 'Match+',
  companion: 'AI call time',
};
const section = (gender: 'male' | 'female' | null) =>
  gender === 'male' ? 'Men' : gender === 'female' ? 'Women' : '—';

export function AdminMatch() {
  return (
    <div className="space-y-12">
      <header>
        <h1 className="display-tight text-3xl">Match</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted text-pretty">
          Two voices, two minutes, at match.onedeck.africa. Whether it is working, who has been
          reported, and who chose the wrong section.
        </p>
      </header>
      <Numbers />
      <CallQuality />
      <Revenue />
      <Verifications />
      <GiftCards />
      <BrandCards />
      <Nights />
      <Reports />
      <AiBlocks />
      <SectionRequests />
    </div>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="mb-3 border-b border-line pb-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em]">
      {children}
    </h2>
  );
}

function Numbers() {
  const [days, setDays] = useState(14);
  const { data, isLoading } = useMatchStats(days);
  if (isLoading || !data) return <Skeleton className="h-64 w-full" />;
  const t: MatchRates = data.totals;
  const busiest = Math.max(1, ...data.days.map((d) => d.calls));
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionTitle>{`The numbers · last ${days} days`}</SectionTitle>
        <div className="flex gap-1">
          {[7, 14, 30].map((n) => (
            <Button
              key={n}
              size="sm"
              variant={n === days ? 'primary' : 'secondary'}
              onClick={() => setDays(n)}
            >
              {n}d
            </Button>
          ))}
        </div>
      </div>

      <p className="text-sm text-muted">
        {data.now.hours.open ? 'Open now' : 'Closed now'} ·{' '}
        <b className="text-body">{data.now.total}</b> online ({data.now.male} men, {data.now.female}{' '}
        women)
      </p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          label="Calls"
          value={t.calls.toLocaleString()}
          hint={`${percent(t.connectRate)} connected · ${percent(t.relayRate)} of those via relay`}
        />
        <Kpi
          label="Average wait"
          value={`${seconds(t.avgWaitSeconds.male)} / ${seconds(t.avgWaitSeconds.female)}`}
          hint="Men / women, before a match"
        />
        <Kpi
          label="Share rate"
          value={percent(t.shareRate)}
          hint="Of calls that ran their full time"
        />
        <Kpi
          label="Report rate"
          value={percent(t.reportRate)}
          hint={`${t.reports} reports · per connected call`}
        />
        <Kpi label="Left early" value={percent(t.earlyLeaveRate)} hint="Of connected calls" />
        <Kpi label="+1 minute" value={percent(t.extendRate)} hint="Both asked for more time" />
      </div>

      <Card className="overflow-x-auto p-0">
        <div
          className="flex h-28 items-end gap-1 border-b border-line px-4 pt-4"
          aria-hidden="true"
        >
          {data.days.map((d) => (
            <div key={d.day} className="flex-1" title={`${d.day}: ${d.calls} calls`}>
              <div
                className="rounded-t-sm bg-accent"
                style={{ height: `${(d.calls / busiest) * 88}px` }}
              />
            </div>
          ))}
        </div>
        <table className="w-full text-sm">
          <thead className="text-left font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
            <tr>
              {[
                'Day',
                'Calls',
                'Connected',
                'Wait (m / w)',
                'Shared',
                'Reports',
                'Peak online',
              ].map((h) => (
                <th key={h} className="px-4 py-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...data.days].reverse().map((d) => (
              <tr key={d.day} className="border-t border-line">
                <td className="px-4 py-2 font-mono text-[12px]">{d.day}</td>
                <td className="px-4 py-2 tabular-nums">{d.calls}</td>
                <td className="px-4 py-2 tabular-nums">{percent(d.connectRate)}</td>
                <td className="px-4 py-2 tabular-nums">
                  {seconds(d.avgWaitSeconds.male)} / {seconds(d.avgWaitSeconds.female)}
                </td>
                <td className="px-4 py-2 tabular-nums">{percent(d.shareRate)}</td>
                <td className="px-4 py-2 tabular-nums">{d.reports}</td>
                <td className="px-4 py-2 tabular-nums">{d.peakOnline}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </section>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <Card className="p-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] tabular-nums">{value}</p>
      <p className="mt-1 text-[12px] text-muted">{hint}</p>
    </Card>
  );
}

function History({ person }: { person: MatchPerson }) {
  return (
    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
      {section(person.gender)} · {person.history.calls} calls · {person.history.leftEarly} left
      early · {person.history.reports} reports all-time
      {person.x ? ` · @${person.x} on X` : ''}
      {person.instagram ? ` · @${person.instagram} on Instagram` : ''}
    </p>
  );
}

function Reports() {
  const { data, isLoading } = useMatchReports();
  const act = useMatchAction();
  if (isLoading || !data) return <Skeleton className="h-48 w-full" />;
  return (
    <section className="space-y-8">
      <div>
        <SectionTitle>{`Reports · ${data.groups.length} ${data.groups.length === 1 ? 'person' : 'people'} waiting`}</SectionTitle>
        {act.error && <p className="mb-3 text-sm text-danger">{act.error.message}</p>}
        {data.groups.length ? (
          <ul className="space-y-4">
            {data.groups.map((group) => (
              <li key={group.userId}>
                <Card className="space-y-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-xl">{group.name}</p>
                      <p className="text-[13px] text-muted">
                        {group.email}
                        {group.username ? ` · @${group.username}` : ''}
                      </p>
                    </div>
                    <span className="rounded-full bg-surface-2 px-2.5 py-1 font-mono text-[11px]">
                      {group.reporters} {group.reporters === 1 ? 'reporter' : 'reporters'}
                    </span>
                  </div>
                  <History person={group} />
                  <ul className="space-y-1.5 text-sm">
                    {group.reports.map((r) => (
                      <li key={`${r.callId}-${r.at}`}>
                        <b>{REASONS[r.reason] ?? r.reason}</b>
                        {r.note ? ` — “${r.note}”` : ''}{' '}
                        <span className="text-muted">· {relativeTime(r.at)}</span>
                        {/* Something said in a zone rather than on a call. */}
                        {r.callId.startsWith('zone:') && (
                          <button
                            type="button"
                            disabled={act.isPending}
                            onClick={() =>
                              act.mutate({ kind: 'remove-post', postId: r.callId.slice(5) })
                            }
                            className="ml-2 font-medium underline underline-offset-4 disabled:opacity-50"
                          >
                            Remove post
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      loading={act.isPending}
                      onClick={() => act.mutate({ kind: 'pause', userId: group.userId, days: 7 })}
                    >
                      Pause 7 days
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={act.isPending}
                      onClick={() => act.mutate({ kind: 'pause', userId: group.userId, days: 30 })}
                    >
                      Pause 30 days
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={act.isPending}
                      onClick={() => act.mutate({ kind: 'dismiss', userId: group.userId })}
                    >
                      Dismiss reports
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No open reports" description="Nobody is waiting on a decision." />
        )}
      </div>

      {data.paused.length > 0 && (
        <div>
          <SectionTitle>{`Paused now · ${data.paused.length}`}</SectionTitle>
          <ul className="divide-y divide-line rounded-2xl border border-line">
            {data.paused.map((person) => (
              <li
                key={person.userId}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <p className="font-medium">
                    {person.name} <span className="text-[13px] text-muted">{person.email}</span>
                  </p>
                  <History person={person} />
                  <p className="text-[12px] text-muted">
                    Paused until{' '}
                    {person.pausedUntil ? new Date(person.pausedUntil).toLocaleString() : '—'}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={act.isPending}
                  onClick={() => act.mutate({ kind: 'unpause', userId: person.userId })}
                >
                  Unpause
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/**
 * People who told an AI companion they are under 18. The call ended and they
 * can't call one again until someone here is satisfied that they are an adult.
 */
function AiBlocks() {
  const { data, isLoading, isError } = useMatchAiBlocks();
  const act = useMatchAction();
  const [asking, setAsking] = useState<string | null>(null);
  if (isError) return <EmptyState title="Couldn’t load AI call blocks" description="Try again." />;
  if (isLoading || !data) return <Skeleton className="h-32 w-full" />;
  return (
    <section>
      <SectionTitle>{`Blocked from AI calls · ${data.length}`}</SectionTitle>
      {data.length ? (
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {data.map((person) => (
            <li
              key={person.userId}
              className="flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div>
                <p className="font-medium">
                  {person.name} <span className="text-[13px] text-muted">{person.email}</span>
                </p>
                <p className="text-[13px] text-muted">
                  Said they’re under 18 {relativeTime(person.at)} ·{' '}
                  {person.age === null ? 'no age on their profile' : `profile says ${person.age}`}
                  {person.clearedBefore ? ` · unblocked ${person.clearedBefore}× before` : ''}
                </p>
              </div>
              {asking === person.userId ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px]">Sure they’re 18 or over?</span>
                  <Button
                    size="sm"
                    loading={act.isPending}
                    onClick={() =>
                      act.mutate(
                        { kind: 'unblock-ai', userId: person.userId },
                        { onSuccess: () => setAsking(null) },
                      )
                    }
                  >
                    Yes, unblock
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setAsking(null)}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    act.reset();
                    setAsking(person.userId);
                  }}
                >
                  Unblock
                </Button>
              )}
              {asking === person.userId && act.isError && (
                <p role="alert" className="w-full text-[13px] text-danger">
                  That didn’t work. Refresh and try again.
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="Nobody blocked"
          description="People who tell our AI they’re under 18 show up here."
        />
      )}
    </section>
  );
}

function SectionRequests() {
  const { data, isLoading } = useMatchSectionRequests();
  const act = useMatchAction();
  if (isLoading || !data) return <Skeleton className="h-32 w-full" />;
  return (
    <section>
      <SectionTitle>{`Section requests · ${data.length}`}</SectionTitle>
      {data.length ? (
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {data.map((ask) => {
            const to = ask.gender === 'male' ? 'female' : 'male';
            return (
              <li
                key={ask.userId}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <p className="font-medium">
                    {ask.name} <span className="text-[13px] text-muted">{ask.email}</span>
                  </p>
                  <p className="text-[13px] text-muted">
                    In the {section(ask.gender).toLowerCase()}’s section
                    {ask.at ? ` · asked ${relativeTime(ask.at)}` : ''}
                    {ask.note ? ` · “${ask.note}”` : ''}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    loading={act.isPending}
                    onClick={() => act.mutate({ kind: 'section', userId: ask.userId, gender: to })}
                  >
                    Move to {section(to).toLowerCase()}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={act.isPending}
                    onClick={() => act.mutate({ kind: 'decline', userId: ask.userId })}
                  >
                    Decline
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title="No requests" description="Nobody has asked to switch section." />
      )}
    </section>
  );
}

/** What Match earned: credit spent by kind, cash in, and credit still held. */
/** One side of a call, in a line: device, route, and what went wrong. */
function SideLine({ who, side }: { who: string; side: MatchQualitySide | null }) {
  if (!side) return <p className="text-[13px] text-muted">{who}: no report</p>;
  return (
    <p className={side.rough || !side.connected ? 'text-[13px] text-danger' : 'text-[13px]'}>
      <b className="font-medium text-body">{who}</b> · {side.device} ·{' '}
      {side.connected
        ? `${side.route === 'relay' ? 'via relay' : 'direct'} · ${side.concealedPct ?? 0}% patched · ${side.lossPct ?? 0}% lost${side.rttMs !== null ? ` · ${side.rttMs}ms` : ''}`
        : 'never connected'}
    </p>
  );
}

/**
 * How calls sounded, as each browser reported when its call ended: audio
 * that was mostly lost or patched over ("rough" — what static sounds like),
 * calls that never connected, and which phones and browsers they happen on.
 */
function CallQuality() {
  const [days, setDays] = useState(7);
  const { data, isLoading } = useMatchQuality(days);
  if (isLoading || !data) return <Skeleton className="h-40 w-full" />;
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionTitle>{`Call quality · last ${days} days`}</SectionTitle>
        <div className="flex gap-1">
          {[1, 7, 30].map((n) => (
            <Button
              key={n}
              size="sm"
              variant={n === days ? 'primary' : 'secondary'}
              onClick={() => setDays(n)}
            >
              {n}d
            </Button>
          ))}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi label="Reports" value={data.reports.toLocaleString()} hint="One per person per call" />
        <Kpi
          label="Rough audio"
          value={percent(data.roughRate)}
          hint="Over 5% of the audio lost or patched over"
        />
        <Kpi label="Never connected" value={percent(data.failRate)} hint="Of all reports" />
      </div>
      {data.devices.length ? (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[34rem] text-sm">
            <thead className="text-left font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
              <tr>
                {['Phone · browser', 'Reports', 'Rough', 'Never connected', 'Via relay'].map(
                  (h) => (
                    <th key={h} className="px-4 py-2 font-medium">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {data.devices.map((row) => (
                <tr key={row.device} className="border-t border-line">
                  <td className="px-4 py-2">{row.device}</td>
                  <td className="px-4 py-2 tabular-nums">{row.reports}</td>
                  <td className="px-4 py-2 tabular-nums">
                    {row.rough} · {percent(row.roughRate)}
                  </td>
                  <td className="px-4 py-2 tabular-nums">
                    {row.failed} · {percent(row.failRate)}
                  </td>
                  <td className="px-4 py-2 tabular-nums">{row.relayed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <EmptyState
          title="No reports yet"
          description="Each browser reports how its call sounded when the call ends."
        />
      )}
      {data.calls.length > 0 && (
        <div>
          <p className="mb-2 text-[13px] text-muted">
            Recent calls that sounded rough or never connected
          </p>
          <ul className="divide-y divide-line rounded-2xl border border-line">
            {data.calls.map((call) => (
              <li key={call.callId} className="space-y-0.5 p-4">
                <p className="font-mono text-[11px] text-muted">
                  {relativeTime(call.matchedAt)} ·{' '}
                  {call.endReason === 'no-connection'
                    ? 'couldn’t connect'
                    : (call.endReason ?? 'ended')}
                </p>
                <SideLine who="Man" side={call.man} />
                <SideLine who="Woman" side={call.woman} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Revenue() {
  const [days, setDays] = useState(30);
  const { data, isLoading } = useMatchRevenue(days);
  if (isLoading || !data) return <Skeleton className="h-48 w-full" />;
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionTitle>{`Money · last ${days} days`}</SectionTitle>
        <div className="flex gap-1">
          {[7, 30, 90].map((n) => (
            <Button
              key={n}
              size="sm"
              variant={n === days ? 'primary' : 'secondary'}
              onClick={() => setDays(n)}
            >
              {n}d
            </Button>
          ))}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Kpi label="Earned" value={naira(data.spentMinor)} hint="Credit spent, after refunds" />
        <Kpi
          label="Top-ups"
          value={naira(data.topupsMinor)}
          hint={`${data.topups} paid · cash in`}
        />
        <Kpi
          label="Gift cards"
          value={naira(data.giftCardsMinor)}
          hint={`${data.giftCards} sold · cash in`}
        />
        <Kpi
          label="Credit held"
          value={naira(data.outstandingMinor)}
          hint="Bought, not yet spent"
        />
        <Kpi
          label="Members"
          value={`${data.plusMembers} · ${data.verifiedPeople}`}
          hint="Match+ now · verified people"
        />
      </div>
      <Card className="p-0">
        <table className="w-full text-sm">
          <thead className="text-left font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
            <tr>
              {['What', 'Sold', 'Earned'].map((h) => (
                <th key={h} className="px-4 py-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(KINDS).map(([kind, label]) => (
              <tr key={kind} className="border-t border-line">
                <td className="px-4 py-2">{label}</td>
                <td className="px-4 py-2 tabular-nums">
                  {data.byKind[kind as keyof typeof data.byKind]?.count ?? 0}
                </td>
                <td className="px-4 py-2 tabular-nums">
                  {naira(data.byKind[kind as keyof typeof data.byKind]?.minor ?? 0)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </section>
  );
}

/** Selfies for the Verified badge: approve, decline, or decline as under 18. */
function Verifications() {
  const { data, isLoading } = useMatchVerifications();
  const act = useMatchMoneyAction();
  if (isLoading || !data) return <Skeleton className="h-32 w-full" />;
  return (
    <section>
      <SectionTitle>{`Verified badge checks · ${data.length}`}</SectionTitle>
      <p className="mb-3 text-[13px] text-muted">
        Approve if the face is clear, the person makes the pose asked for, and they look 18 or over.
        The photo is deleted as soon as you decide; a decline refunds their credit.
      </p>
      {act.error && <p className="mb-3 text-sm text-danger">{act.error.message}</p>}
      {data.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((check) => (
            <li key={check.id}>
              <Card className="space-y-3 p-4">
                {check.photo && (
                  <img
                    src={check.photo}
                    alt={`Selfie from ${check.name}`}
                    className="aspect-[3/4] w-full rounded-lg object-cover"
                  />
                )}
                <div>
                  <p className="font-medium">{check.name}</p>
                  <p className="text-[13px] text-muted">{check.email}</p>
                  <p className="mt-1 text-[13px]">
                    Asked for <b>{check.prompt}</b>
                    {check.submittedAt ? ` · ${relativeTime(check.submittedAt)}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    loading={act.isPending}
                    onClick={() => act.mutate({ kind: 'approve', id: check.id })}
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={act.isPending}
                    onClick={() => act.mutate({ kind: 'decline', id: check.id })}
                  >
                    Decline
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={act.isPending}
                    onClick={() => act.mutate({ kind: 'decline', id: check.id, underage: true })}
                  >
                    Under 18 — remove
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No checks waiting" description="New selfies appear here." />
      )}
    </section>
  );
}

const GIFT_CARD_PRODUCTS = [
  { value: 'credit-1000', label: '₦1,000 of credit' },
  { value: 'credit-2000', label: '₦2,000 of credit' },
  { value: 'credit-5000', label: '₦5,000 of credit' },
  { value: 'plus-30', label: '30 days of Match+' },
];

/** A batch's codes as a spreadsheet, saved straight to the computer. */
function downloadCodes({ batch, codes }: MatchGiftCardCodes) {
  const rows = [
    ['code', 'link', 'status'],
    ...codes.map((c) => [c.code, c.link, c.status ?? 'active']),
  ];
  const csv = rows
    .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `match-gift-cards-${batch.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

/** Gift cards: what sold, what is unclaimed, free batches for sponsors, and cancelling one. */
function GiftCards() {
  const { data, isLoading } = useMatchGiftCards();
  const act = useMatchGiftCardAction();
  const [form, setForm] = useState({ product: 'credit-1000', count: '50', batch: '' });
  if (isLoading || !data) return <Skeleton className="h-40 w-full" />;
  const issue = (event: FormEvent) => {
    event.preventDefault();
    act.mutate(
      { kind: 'issue', product: form.product, count: Number(form.count), batch: form.batch.trim() },
      {
        onSuccess: (result) => {
          downloadCodes(result as MatchGiftCardCodes);
          setForm({ ...form, batch: '' });
        },
      },
    );
  };
  return (
    <section className="space-y-4">
      <SectionTitle>Gift cards</SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Sold" value={naira(data.soldMinor)} hint={`${data.sold} cards, all time`} />
        <Kpi label="Claimed" value={String(data.redeemed)} hint="Bought or issued, then used" />
        <Kpi
          label="Unclaimed credit"
          value={naira(data.unclaimedCreditMinor)}
          hint={`${data.unclaimedCredit} live credit cards`}
        />
        <Kpi label="Unclaimed Match+" value={String(data.unclaimedPlus)} hint="Live 30-day cards" />
      </div>
      <Card className="p-5">
        <p className="mb-4 text-[13px] text-muted">
          Free cards for a sponsor or a giveaway. They are live at once for 12 months, and the codes
          download as a spreadsheet — anyone holding a code can claim it, so share them carefully.
        </p>
        <form onSubmit={issue} className="grid gap-4 md:grid-cols-4">
          <Select
            label="Card"
            options={GIFT_CARD_PRODUCTS}
            value={form.product}
            onChange={(event) => setForm({ ...form, product: event.target.value })}
          />
          <Input
            label="How many"
            type="number"
            min={1}
            max={500}
            required
            value={form.count}
            onChange={(event) => setForm({ ...form, count: event.target.value })}
          />
          <Input
            label="For"
            placeholder="Zobo Co giveaway"
            required
            maxLength={80}
            value={form.batch}
            onChange={(event) => setForm({ ...form, batch: event.target.value })}
          />
          <div className="flex items-end">
            <Button type="submit" loading={act.isPending}>
              Issue and download
            </Button>
          </div>
        </form>
        {act.error && <p className="mt-3 text-sm text-danger">{act.error.message}</p>}
      </Card>
      {data.batches.length > 0 && (
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {data.batches.map((batch) => (
            <li key={batch.batch} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-medium">{batch.batch}</p>
                <p className="text-[13px] text-muted">
                  {batch.count} × {batch.label} · {batch.redeemed} claimed ·{' '}
                  {relativeTime(batch.createdAt)}
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  act.mutate(
                    { kind: 'batch', batch: batch.batch },
                    { onSuccess: (result) => downloadCodes(result as MatchGiftCardCodes) },
                  )
                }
              >
                Download codes
              </Button>
            </li>
          ))}
        </ul>
      )}
      {data.cards.length ? (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="text-left font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
              <tr>
                {['Card', 'From', 'Status', ''].map((h) => (
                  <th key={h} className="px-4 py-2 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.cards.map((card) => (
                <tr key={card.reference} className="border-t border-line">
                  <td className="px-4 py-2">
                    {card.label}
                    <span className="block font-mono text-[11px] text-muted">{card.reference}</span>
                  </td>
                  <td className="px-4 py-2 text-[13px]">
                    {card.buyer}
                    <span className="block text-muted">
                      {card.mode === 'issued'
                        ? 'Issued free'
                        : card.mode === 'test'
                          ? 'Test'
                          : naira(card.priceMinor)}{' '}
                      · {relativeTime(card.createdAt)}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-[13px]">
                    {card.status === 'redeemed'
                      ? `Claimed by ${card.redeemedBy ?? 'someone'}${card.redeemedAt ? ` · ${relativeTime(card.redeemedAt)}` : ''}`
                      : card.status === 'void'
                        ? 'Cancelled'
                        : 'Unclaimed'}
                  </td>
                  <td className="px-4 py-2 text-right">
                    {card.status === 'active' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={act.isPending}
                        onClick={() => act.mutate({ kind: 'void', reference: card.reference })}
                      >
                        Cancel
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <EmptyState title="No gift cards yet" description="Bought and issued cards appear here." />
      )}
    </section>
  );
}

/**
 * Other brands' gift cards (Chowdeck, Jumia…), through Reloadly: the wallet
 * Deck buys them from, which brands are on sale and at what markup, and any
 * paid order Reloadly hasn't filled yet.
 */
function BrandCards() {
  const { data, isLoading } = useMatchBrandCards();
  const act = useMatchBrandAction();
  const [filter, setFilter] = useState('');
  if (isLoading || !data) return <Skeleton className="h-40 w-full" />;
  const shown = data.products.filter(
    (product) => product.enabled || product.brand.toLowerCase().includes(filter.toLowerCase()),
  );
  const stuck = data.orders.filter((order) => order.status === 'stuck' || order.status === 'paid');
  return (
    <section className="space-y-4">
      <SectionTitle>Brand gift cards</SectionTitle>
      {!data.configured ? (
        <p className="text-[13px] text-muted">
          Add RELOADLY_CLIENT_ID and RELOADLY_CLIENT_SECRET on Render to sell other brands’ cards.
          Until then nothing is offered.
        </p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Kpi
              label="Reloadly wallet"
              value={
                data.wallet
                  ? `${data.wallet.balance.toLocaleString()} ${data.wallet.currencyCode}`
                  : '—'
              }
              hint={data.environment === 'live' ? 'Live' : 'Sandbox — test money'}
            />
            <Kpi
              label="On sale"
              value={String(data.products.filter((p) => p.enabled).length)}
              hint={`${data.products.length} synced`}
            />
            <Kpi
              label="Waiting on Reloadly"
              value={String(stuck.length)}
              hint="Paid, no code yet"
            />
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <Button loading={act.isPending} onClick={() => act.mutate({ kind: 'sync' })}>
              Sync catalogue
            </Button>
            <Input
              label="Find a brand"
              placeholder="Chowdeck"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            />
          </div>
          {act.error && <p className="text-sm text-danger">{act.error.message}</p>}
          {shown.length > 0 && (
            <Card className="overflow-x-auto p-0">
              <table className="w-full min-w-[40rem] text-sm">
                <thead className="text-left font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                  <tr>
                    {['Brand', 'Prices', 'Reloadly discount', 'Markup %', 'On sale'].map((h) => (
                      <th key={h} className="px-4 py-2 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shown.slice(0, 60).map((product) => (
                    <tr key={product.productId} className="border-t border-line">
                      <td className="px-4 py-2">
                        {product.brand}
                        <span className="block text-[12px] text-muted">{product.name}</span>
                      </td>
                      <td className="px-4 py-2 text-[12px]">
                        {product.sellable
                          ? product.amounts
                              .filter((a) => a.priceMinor !== null)
                              .slice(0, 3)
                              .map(
                                (a) =>
                                  `${a.face.toLocaleString()} ${product.currency} → ${naira(a.priceMinor!)}`,
                              )
                              .join(' · ')
                          : 'Not priced in naira — can’t be sold'}
                      </td>
                      <td className="px-4 py-2 tabular-nums">{product.discountPct}%</td>
                      <td className="px-4 py-2">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          defaultValue={product.markupPct}
                          aria-label={`Markup for ${product.brand}`}
                          className="w-20 rounded-md border border-line bg-surface px-2 py-1 tabular-nums"
                          onBlur={(event) => {
                            const markupPct = Number(event.target.value);
                            if (markupPct !== product.markupPct) {
                              act.mutate({
                                kind: 'product',
                                productId: product.productId,
                                markupPct,
                              });
                            }
                          }}
                        />
                      </td>
                      <td className="px-4 py-2">
                        <Button
                          size="sm"
                          variant={product.enabled ? 'primary' : 'secondary'}
                          disabled={!product.sellable}
                          onClick={() =>
                            act.mutate({
                              kind: 'product',
                              productId: product.productId,
                              enabled: !product.enabled,
                            })
                          }
                        >
                          {product.enabled ? 'On sale' : 'Off'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </>
      )}
      {data.orders.length > 0 && (
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {data.orders.map((order) => (
            <li
              key={order.reference}
              className="flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div>
                <p className="font-medium">
                  {order.faceValue.toLocaleString()} {order.faceCurrency} {order.brand} ·{' '}
                  {naira(order.priceMinor)}
                  {order.mode === 'test' && <span className="text-muted"> · test</span>}
                </p>
                <p className="text-[13px] text-muted">
                  {order.buyer} · {relativeTime(order.createdAt)} ·{' '}
                  {order.status === 'fulfilled'
                    ? `filled${order.costAmount !== null ? ` (cost ${order.costAmount.toLocaleString()} ${order.costCurrency})` : ''}`
                    : order.status}
                </p>
                {order.problem && <p className="text-[13px] text-danger">{order.problem}</p>}
              </div>
              {(order.status === 'stuck' || order.status === 'paid') && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    loading={act.isPending}
                    onClick={() => act.mutate({ kind: 'retry', reference: order.reference })}
                  >
                    Retry
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={act.isPending}
                    onClick={() => act.mutate({ kind: 'refund', reference: order.reference })}
                  >
                    Refund as credit
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const EMPTY_NIGHT = {
  day: '',
  sponsorName: '',
  sponsorLine: '',
  sponsorUrl: '',
  themeTitle: '',
  themeBlurb: '',
  themeEntry: '',
};

/** Evenings with a sponsor's line on the countdown, or a theme people pay to join. */
function Nights() {
  const { data, isLoading } = useMatchNights();
  const act = useMatchMoneyAction();
  const [form, setForm] = useState(EMPTY_NIGHT);
  const set = (key: keyof typeof EMPTY_NIGHT) => (event: { target: { value: string } }) =>
    setForm({ ...form, [key]: event.target.value });

  const save = (event: FormEvent) => {
    event.preventDefault();
    act.mutate(
      {
        kind: 'saveNight',
        night: {
          day: form.day,
          sponsor: form.sponsorName.trim()
            ? {
                name: form.sponsorName.trim(),
                line: form.sponsorLine.trim(),
                url: form.sponsorUrl.trim(),
              }
            : null,
          theme: form.themeTitle.trim()
            ? {
                title: form.themeTitle.trim(),
                blurb: form.themeBlurb.trim(),
                entryMinor: Math.round(Number(form.themeEntry || 0) * 100),
              }
            : null,
        },
      },
      { onSuccess: () => setForm(EMPTY_NIGHT) },
    );
  };

  return (
    <section className="space-y-4">
      <SectionTitle>Sponsored and themed nights</SectionTitle>
      <Card className="p-5">
        <form onSubmit={save} className="grid gap-4 md:grid-cols-2">
          <Input label="Date (Lagos)" type="date" required value={form.day} onChange={set('day')} />
          <div className="hidden md:block" />
          <Input
            label="Sponsor"
            placeholder="Zobo Co"
            value={form.sponsorName}
            onChange={set('sponsorName')}
            hint="Shown as “presented by” on the countdown and the waiting screen."
          />
          <Input
            label="Sponsor line"
            placeholder="Cold zobo, warm voices"
            value={form.sponsorLine}
            onChange={set('sponsorLine')}
          />
          <Input
            label="Sponsor link"
            placeholder="https://"
            value={form.sponsorUrl}
            onChange={set('sponsorUrl')}
          />
          <div className="hidden md:block" />
          <Input
            label="Theme"
            placeholder="Over-30s night"
            value={form.themeTitle}
            onChange={set('themeTitle')}
            hint="Leave empty for a normal night."
          />
          <Input
            label="Theme line"
            placeholder="Grown conversation only"
            value={form.themeBlurb}
            onChange={set('themeBlurb')}
          />
          <Input
            label="Entry (₦)"
            type="number"
            min={0}
            step={50}
            placeholder="300"
            value={form.themeEntry}
            onChange={set('themeEntry')}
            hint="Paid from credit to join that night. 0 for a free theme."
          />
          <div className="flex items-end">
            <Button type="submit" loading={act.isPending}>
              Save night
            </Button>
          </div>
        </form>
        {act.error && <p className="mt-3 text-sm text-danger">{act.error.message}</p>}
      </Card>
      {isLoading || !data ? (
        <Skeleton className="h-24 w-full" />
      ) : data.length ? (
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {data.map((night) => (
            <li key={night.day} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-mono text-[13px]">{night.day}</p>
                <p className="text-sm">
                  {night.theme ? (
                    <b>
                      {night.theme.title} ·{' '}
                      {night.theme.entryMinor ? naira(night.theme.entryMinor) : 'free'}
                    </b>
                  ) : (
                    'Normal night'
                  )}
                  {night.sponsor ? ` · presented by ${night.sponsor.name}` : ''}
                </p>
                {night.theme && night.theme.entryMinor > 0 && (
                  <p className="text-[12px] text-muted">
                    {night.entries} joined · {naira(night.entriesMinor)}
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setForm({
                      day: night.day,
                      sponsorName: night.sponsor?.name ?? '',
                      sponsorLine: night.sponsor?.line ?? '',
                      sponsorUrl: night.sponsor?.url ?? '',
                      themeTitle: night.theme?.title ?? '',
                      themeBlurb: night.theme?.blurb ?? '',
                      themeEntry: night.theme ? String(night.theme.entryMinor / 100) : '',
                    })
                  }
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={act.isPending}
                  onClick={() => act.mutate({ kind: 'removeNight', day: night.day })}
                >
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No nights set" description="Every night runs as normal." />
      )}
    </section>
  );
}
