import { useState, type FormEvent } from 'react';
import { DailyChart } from '@/components/admin/BarChart';
import {
  Button,
  Empty,
  ErrorNote,
  LoadError,
  Loading,
  Meta,
  Note,
  PageCount,
  PageIntro,
  Panel,
  Rows,
  Section,
  StatStrip,
  Table,
  Tabs,
  Tag,
} from '@/components/admin/ui';
import { Input, Select } from '@/components/ui/Field';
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
    <div className="space-y-10">
      <PageIntro>
        Two voices, two minutes, at match.onedeck.africa. Whether it is working, who has been
        reported, and who chose the wrong section.
      </PageIntro>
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

/** The range picker the measured sections share. */
function Range({
  label,
  days,
  choices,
  onChange,
}: {
  label: string;
  days: number;
  choices: number[];
  onChange: (days: number) => void;
}) {
  return (
    <Tabs
      label={label}
      value={days}
      options={choices.map((n) => ({ value: n, label: n === 1 ? '1 day' : `${n} days` }))}
      onChange={onChange}
    />
  );
}

function Numbers() {
  const [days, setDays] = useState(14);
  const { data, isLoading, error, refetch } = useMatchStats(days);
  const t = data?.totals;
  return (
    <Section
      title="The numbers"
      count={`last ${days} days`}
      action={<Range label="Days to count" days={days} choices={[7, 14, 30]} onChange={setDays} />}
    >
      {isLoading ? (
        <Loading rows={2} className="h-48" />
      ) : !data || !t ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : (
        <div className="space-y-4">
          <PageCount>{data.now.total} online</PageCount>
          <p className="flex flex-wrap items-center gap-2.5 text-[13px] text-muted">
            <Tag tone={data.now.hours.open ? 'green' : 'neutral'}>
              {data.now.hours.open ? 'Open now' : 'Closed now'}
            </Tag>
            {data.now.total} online ({data.now.male} men, {data.now.female} women)
          </p>
          <StatStrip
            stats={[
              {
                label: 'Calls',
                value: t.calls.toLocaleString(),
                note: `${percent(t.connectRate)} connected, ${percent(t.relayRate)} of those via relay`,
              },
              {
                label: 'Average wait',
                value: `${seconds(t.avgWaitSeconds.male)} / ${seconds(t.avgWaitSeconds.female)}`,
                note: 'Men / women, before a match',
              },
              {
                label: 'Share rate',
                value: percent(t.shareRate),
                note: 'Of calls that ran their full time',
              },
              {
                label: 'Report rate',
                value: percent(t.reportRate),
                note: `${t.reports} reports, per connected call`,
              },
              { label: 'Left early', value: percent(t.earlyLeaveRate), note: 'Of connected calls' },
              {
                label: '+1 minute',
                value: percent(t.extendRate),
                note: 'Both asked for more time',
              },
            ]}
          />
          <Panel className="p-4 sm:p-5">
            <h3 className="mb-3 text-[13px] tracking-normal text-muted">Calls a day</h3>
            <DailyChart
              label="Calls a day"
              days={data.days.map((d) => d.day)}
              values={data.days.map((d) => d.calls)}
              format={(value) => `${value} ${value === 1 ? 'call' : 'calls'}`}
            />
          </Panel>
          <Table
            label="Match, day by day"
            minWidth="40rem"
            heads={[
              'Day',
              'Calls',
              'Connected',
              'Wait (m / w)',
              'Shared',
              'Reports',
              'Peak online',
            ]}
          >
            {[...data.days].reverse().map((d) => (
              <tr key={d.day} className="font-mono tabular-nums">
                <td>{d.day}</td>
                <td>{d.calls}</td>
                <td>{percent(d.connectRate)}</td>
                <td>
                  {seconds(d.avgWaitSeconds.male)} / {seconds(d.avgWaitSeconds.female)}
                </td>
                <td>{percent(d.shareRate)}</td>
                <td>{d.reports}</td>
                <td>{d.peakOnline}</td>
              </tr>
            ))}
          </Table>
        </div>
      )}
    </Section>
  );
}

function History({ person }: { person: MatchPerson }) {
  return (
    <Meta>
      {section(person.gender)} · {person.history.calls} calls · {person.history.leftEarly} left
      early · {person.history.reports} reports all-time
      {person.x ? ` · @${person.x} on X` : ''}
      {person.instagram ? ` · @${person.instagram} on Instagram` : ''}
    </Meta>
  );
}

function Reports() {
  const { data, isLoading, error, refetch } = useMatchReports();
  const act = useMatchAction();
  if (isLoading) return <Loading rows={1} className="h-48" />;
  if (!data) return <LoadError error={error} onRetry={() => void refetch()} />;
  return (
    <>
      <Section
        title="Reports"
        count={`${data.groups.length} ${data.groups.length === 1 ? 'person' : 'people'} waiting`}
      >
        {act.error && <ErrorNote>{act.error.message}</ErrorNote>}
        {data.groups.length ? (
          <ul className="space-y-4">
            {data.groups.map((group) => (
              <li key={group.userId}>
                <Panel className="space-y-4 p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[17px]">{group.name}</h3>
                      <p className="mt-0.5 break-all text-[13px] text-muted">
                        {group.email}
                        {group.username ? ` · @${group.username}` : ''}
                      </p>
                    </div>
                    <Tag tone="orange">
                      {group.reporters} {group.reporters === 1 ? 'reporter' : 'reporters'}
                    </Tag>
                  </div>
                  <History person={group} />
                  <ul className="space-y-1.5 text-sm">
                    {group.reports.map((r) => (
                      <li key={`${r.callId}-${r.at}`}>
                        <b className="font-medium">{REASONS[r.reason] ?? r.reason}</b>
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
                      variant="ghost"
                      loading={act.isPending}
                      onClick={() => act.mutate({ kind: 'dismiss', userId: group.userId })}
                    >
                      Dismiss reports
                    </Button>
                  </div>
                </Panel>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="No open reports" description="Nobody is waiting on a decision." />
        )}
      </Section>

      {data.paused.length > 0 && (
        <Section title="Paused now" count={data.paused.length}>
          <Rows>
            {data.paused.map((person) => (
              <li
                key={person.userId}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <p className="text-[14px]">
                    {person.name} <span className="text-[13px] text-muted">{person.email}</span>
                  </p>
                  <History person={person} />
                  <p className="font-mono text-[12px] text-muted">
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
          </Rows>
        </Section>
      )}
    </>
  );
}

/**
 * People who told an AI companion they are under 18. The call ended and they
 * can't call one again until someone here is satisfied that they are an adult.
 */
function AiBlocks() {
  const { data, isLoading, error, refetch } = useMatchAiBlocks();
  const act = useMatchAction();
  const [asking, setAsking] = useState<string | null>(null);
  if (isLoading) return <Loading rows={1} className="h-32" />;
  if (!data) return <LoadError error={error} onRetry={() => void refetch()} />;
  return (
    <Section title="Blocked from AI calls" count={data.length}>
      {data.length ? (
        <Rows>
          {data.map((person) => (
            <li
              key={person.userId}
              className="flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div>
                <p className="text-[14px]">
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
                <div className="w-full">
                  <ErrorNote>That didn’t work. Refresh and try again.</ErrorNote>
                </div>
              )}
            </li>
          ))}
        </Rows>
      ) : (
        <Empty
          title="Nobody blocked"
          description="People who tell our AI they’re under 18 show up here."
        />
      )}
    </Section>
  );
}

function SectionRequests() {
  const { data, isLoading, error, refetch } = useMatchSectionRequests();
  const act = useMatchAction();
  if (isLoading) return <Loading rows={1} className="h-32" />;
  if (!data) return <LoadError error={error} onRetry={() => void refetch()} />;
  return (
    <Section title="Section requests" count={data.length}>
      {data.length ? (
        <Rows>
          {data.map((ask) => {
            const to = ask.gender === 'male' ? 'female' : 'male';
            return (
              <li
                key={ask.userId}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <p className="text-[14px]">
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
        </Rows>
      ) : (
        <Empty title="No requests" description="Nobody has asked to switch section." />
      )}
    </Section>
  );
}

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
  const { data, isLoading, error, refetch } = useMatchQuality(days);
  if (isLoading) return <Loading rows={1} className="h-40" />;
  if (!data) return <LoadError error={error} onRetry={() => void refetch()} />;
  return (
    <Section
      title="Call quality"
      count={`last ${days} ${days === 1 ? 'day' : 'days'}`}
      action={
        <Range label="Days of call quality" days={days} choices={[1, 7, 30]} onChange={setDays} />
      }
    >
      <StatStrip
        stats={[
          {
            label: 'Reports',
            value: data.reports.toLocaleString(),
            note: 'One per person per call',
          },
          {
            label: 'Rough audio',
            value: percent(data.roughRate),
            note: 'Over 5% of the audio lost or patched over',
          },
          { label: 'Never connected', value: percent(data.failRate), note: 'Of all reports' },
        ]}
      />
      {data.devices.length ? (
        <Table
          label="Calls by phone and browser"
          minWidth="34rem"
          heads={['Phone · browser', 'Reports', 'Rough', 'Never connected', 'Via relay']}
        >
          {data.devices.map((row) => (
            <tr key={row.device}>
              <td>{row.device}</td>
              <td className="font-mono tabular-nums">{row.reports}</td>
              <td className="font-mono tabular-nums">
                {row.rough} · {percent(row.roughRate)}
              </td>
              <td className="font-mono tabular-nums">
                {row.failed} · {percent(row.failRate)}
              </td>
              <td className="font-mono tabular-nums">{row.relayed}</td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty
          title="No reports yet"
          description="Each browser reports how its call sounded when the call ends."
        />
      )}
      {data.calls.length > 0 && (
        <div>
          <p className="mb-2 text-[13px] text-muted">
            Recent calls that sounded rough or never connected
          </p>
          <Rows>
            {data.calls.map((call) => (
              <li key={call.callId} className="space-y-0.5 p-4">
                <p className="font-mono text-[12px] text-muted">
                  {relativeTime(call.matchedAt)} ·{' '}
                  {call.endReason === 'no-connection'
                    ? 'couldn’t connect'
                    : (call.endReason ?? 'ended')}
                </p>
                <SideLine who="Man" side={call.man} />
                <SideLine who="Woman" side={call.woman} />
              </li>
            ))}
          </Rows>
        </div>
      )}
    </Section>
  );
}

/** What Match earned: credit spent by kind, cash in, and credit still held. */
function Revenue() {
  const [days, setDays] = useState(30);
  const { data, isLoading, error, refetch } = useMatchRevenue(days);
  if (isLoading) return <Loading rows={1} className="h-48" />;
  if (!data) return <LoadError error={error} onRetry={() => void refetch()} />;
  return (
    <Section
      title="Money"
      count={`last ${days} ${days === 1 ? 'day' : 'days'}`}
      action={<Range label="Days of money" days={days} choices={[7, 30, 90]} onChange={setDays} />}
    >
      <StatStrip
        stats={[
          { label: 'Earned', value: naira(data.spentMinor), note: 'Credit spent, after refunds' },
          {
            label: 'Top-ups',
            value: naira(data.topupsMinor),
            note: `${data.topups} paid · cash in`,
          },
          {
            label: 'Gift cards',
            value: naira(data.giftCardsMinor),
            note: `${data.giftCards} sold · cash in`,
          },
          {
            label: 'Credit held',
            value: naira(data.outstandingMinor),
            note: 'Bought, not yet spent',
          },
          {
            label: 'Members',
            value: `${data.plusMembers} · ${data.verifiedPeople}`,
            note: 'Match+ now · verified people',
          },
        ]}
      />
      <Table label="Earned by kind" minWidth="20rem" heads={['What', 'Sold', 'Earned']}>
        {Object.entries(KINDS).map(([kind, label]) => (
          <tr key={kind}>
            <td>{label}</td>
            <td className="font-mono tabular-nums">
              {data.byKind[kind as keyof typeof data.byKind]?.count ?? 0}
            </td>
            <td className="font-mono tabular-nums">
              {naira(data.byKind[kind as keyof typeof data.byKind]?.minor ?? 0)}
            </td>
          </tr>
        ))}
      </Table>
    </Section>
  );
}

/** Selfies for the Verified badge: approve, decline, or decline as under 18. */
function Verifications() {
  const { data, isLoading, error, refetch } = useMatchVerifications();
  const act = useMatchMoneyAction();
  if (isLoading) return <Loading rows={1} className="h-32" />;
  if (!data) return <LoadError error={error} onRetry={() => void refetch()} />;
  return (
    <Section
      title="Verified badge checks"
      count={data.length}
      description="Approve if the face is clear, the person makes the pose asked for, and they look 18 or over. The photo is deleted as soon as you decide; a decline refunds their credit."
    >
      {act.error && <ErrorNote>{act.error.message}</ErrorNote>}
      {data.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((check) => (
            <li key={check.id}>
              <Panel className="space-y-3 p-3">
                {check.photo && (
                  <img
                    src={check.photo}
                    alt={`Selfie from ${check.name}`}
                    className="aspect-[3/4] w-full rounded-lg object-cover"
                  />
                )}
                <div>
                  <p className="text-[14px]">{check.name}</p>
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
                    variant="danger"
                    loading={act.isPending}
                    onClick={() => act.mutate({ kind: 'decline', id: check.id, underage: true })}
                  >
                    Under 18 — remove
                  </Button>
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No checks waiting" description="New selfies appear here." />
      )}
    </Section>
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
  const { data, isLoading, error, refetch } = useMatchGiftCards();
  const act = useMatchGiftCardAction();
  const [form, setForm] = useState({ product: 'credit-1000', count: '50', batch: '' });
  if (isLoading) return <Loading rows={1} className="h-40" />;
  if (!data) return <LoadError error={error} onRetry={() => void refetch()} />;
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
    <Section title="Gift cards">
      <StatStrip
        stats={[
          { label: 'Sold', value: naira(data.soldMinor), note: `${data.sold} cards, all time` },
          { label: 'Claimed', value: String(data.redeemed), note: 'Bought or issued, then used' },
          {
            label: 'Unclaimed credit',
            value: naira(data.unclaimedCreditMinor),
            note: `${data.unclaimedCredit} live credit cards`,
          },
          {
            label: 'Unclaimed Match+',
            value: String(data.unclaimedPlus),
            note: 'Live 30-day cards',
          },
        ]}
      />
      <Panel className="space-y-4 p-4 sm:p-5">
        <p className="max-w-2xl text-[13px] leading-relaxed text-muted">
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
        {act.error && <ErrorNote>{act.error.message}</ErrorNote>}
      </Panel>
      {data.batches.length > 0 && (
        <Rows>
          {data.batches.map((batch) => (
            <li key={batch.batch} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-[14px]">{batch.batch}</p>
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
        </Rows>
      )}
      {data.cards.length ? (
        <Table label="Gift cards" minWidth="40rem" heads={['Card', 'From', 'Status', '']}>
          {data.cards.map((card) => (
            <tr key={card.reference}>
              <td>
                {card.label}
                <span className="block font-mono text-[12px] text-muted">{card.reference}</span>
              </td>
              <td>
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
              <td>
                {card.status === 'redeemed'
                  ? `Claimed by ${card.redeemedBy ?? 'someone'}${card.redeemedAt ? ` · ${relativeTime(card.redeemedAt)}` : ''}`
                  : card.status === 'void'
                    ? 'Cancelled'
                    : 'Unclaimed'}
              </td>
              <td className="text-right">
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
        </Table>
      ) : (
        <Empty title="No gift cards yet" description="Bought and issued cards appear here." />
      )}
    </Section>
  );
}

/**
 * Other brands' gift cards (Chowdeck, Jumia…), through Reloadly: the wallet
 * Deck buys them from, which brands are on sale and at what markup, and any
 * paid order Reloadly hasn't filled yet.
 */
function BrandCards() {
  const { data, isLoading, error, refetch } = useMatchBrandCards();
  const act = useMatchBrandAction();
  const [filter, setFilter] = useState('');
  if (isLoading) return <Loading rows={1} className="h-40" />;
  if (!data) return <LoadError error={error} onRetry={() => void refetch()} />;
  const shown = data.products.filter(
    (product) => product.enabled || product.brand.toLowerCase().includes(filter.toLowerCase()),
  );
  const stuck = data.orders.filter((order) => order.status === 'stuck' || order.status === 'paid');
  return (
    <Section title="Brand gift cards">
      {!data.configured ? (
        <Note>
          Add RELOADLY_CLIENT_ID and RELOADLY_CLIENT_SECRET on Render to sell other brands’ cards.
          Until then nothing is offered.
        </Note>
      ) : (
        <>
          <StatStrip
            stats={[
              {
                label: 'Reloadly wallet',
                value: data.wallet
                  ? `${data.wallet.balance.toLocaleString()} ${data.wallet.currencyCode}`
                  : '—',
                note: data.environment === 'live' ? 'Live' : 'Sandbox — test money',
              },
              {
                label: 'On sale',
                value: String(data.products.filter((p) => p.enabled).length),
                note: `${data.products.length} synced`,
              },
              {
                label: 'Waiting on Reloadly',
                value: String(stuck.length),
                note: 'Paid, no code yet',
              },
            ]}
          />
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
          {act.error && <ErrorNote>{act.error.message}</ErrorNote>}
          {shown.length > 0 && (
            <Table
              label="Brand gift cards"
              minWidth="40rem"
              heads={['Brand', 'Prices', 'Reloadly discount', 'Markup %', 'On sale']}
            >
              {shown.slice(0, 60).map((product) => (
                <tr key={product.productId}>
                  <td>
                    {product.brand}
                    <span className="block text-[12px] text-muted">{product.name}</span>
                  </td>
                  <td className="text-[12px]">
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
                  <td className="font-mono tabular-nums">{product.discountPct}%</td>
                  <td>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      defaultValue={product.markupPct}
                      aria-label={`Markup for ${product.brand}`}
                      className="h-9 w-20 border border-line bg-surface-2 px-2 font-mono tabular-nums"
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
                  <td>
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
            </Table>
          )}
        </>
      )}
      {data.orders.length > 0 && (
        <Rows>
          {data.orders.map((order) => (
            <li
              key={order.reference}
              className="flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div>
                <p className="text-[14px]">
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
        </Rows>
      )}
    </Section>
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
  const { data, isLoading, error, refetch } = useMatchNights();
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
    <Section title="Sponsored and themed nights">
      <Panel className="space-y-4 p-4 sm:p-5">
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
        {act.error && <ErrorNote>{act.error.message}</ErrorNote>}
      </Panel>
      {isLoading ? (
        <Loading rows={1} className="h-24" />
      ) : !data ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : data.length ? (
        <Rows>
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
                  <p className="font-mono text-[12px] text-muted">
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
        </Rows>
      ) : (
        <Empty title="No nights set" description="Every night runs as normal." />
      )}
    </Section>
  );
}
