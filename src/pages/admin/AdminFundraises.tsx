import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  Button,
  Empty,
  ErrorNote,
  LoadError,
  Loading,
  Meta,
  PageCount,
  PageIntro,
  Panel,
  Rows,
  Section,
  StatStrip,
  Tag,
} from '@/components/admin/ui';
import { Avatar } from '@/components/ui/Avatar';
import { Textarea } from '@/components/ui/Field';
import { VerifiedMark } from '@/components/ui/VerifiedMark';
import { useFundraiseApplications, useReviewFundraise } from '@/hooks/useAdmin';
import { formatMoney, relativeTime } from '@/lib/utils';
import type { FundraiseApplicationRow } from '@/types';

/**
 * Applications waiting on a decision.
 *
 * The most consequential yes/no in the admin area: approving one lets somebody
 * collect money from strangers through Deck. Everything they wrote is on the
 * card, so the decision never needs a second tab.
 */
export function AdminFundraises() {
  const { data, isLoading, error, refetch } = useFundraiseApplications();

  return (
    <div className="space-y-8">
      {data && <PageCount>{data.pending.length} waiting</PageCount>}
      <PageIntro>
        Launches applying to raise money, and every raise already running. Approving one opens
        contributions immediately — Deck is the name on the payment page.
      </PageIntro>

      {isLoading ? (
        <Loading className="h-52" />
      ) : !data ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          {/* The book, above the queue. Deciding on a new application is easier
              next to what has already been approved and how it is going. */}
          {data.approved.length > 0 && (
            <StatStrip
              stats={[
                { label: 'Raised', value: formatMoney(data.totals.raisedMinor) },
                { label: 'Across targets of', value: formatMoney(data.totals.targetMinor) },
                { label: 'Backers', value: data.totals.backers },
                {
                  label: 'Taking money now',
                  value: `${data.totals.live} of ${data.approved.length}`,
                },
              ]}
            />
          )}

          <Section title="Waiting on a decision" count={data.pending.length}>
            {data.pending.length ? (
              <ul className="space-y-4">
                {data.pending.map((row) => (
                  <ApplicationCard key={row.slug} row={row} />
                ))}
              </ul>
            ) : (
              <Empty
                title="Nothing waiting"
                description="No launch is currently applying to raise money."
              />
            )}
          </Section>

          {data.approved.length > 0 && (
            <Section title="Approved" count={data.approved.length}>
              <Rows>
                {data.approved.map((row) => (
                  <ApprovedRow key={row.slug} row={row} />
                ))}
              </Rows>
            </Section>
          )}
        </>
      )}
    </div>
  );
}

/**
 * One approved raise, with how far along it is.
 *
 * Compact by design: this is a ledger to scan, not a queue to act on. The only
 * state worth calling out is a raise that has been approved but is not actually
 * collecting — paused or closed — because that is the one a reader would
 * otherwise miscount as live.
 */
function ApprovedRow({ row }: { row: FundraiseApplicationRow }) {
  return (
    <li className="space-y-2.5 p-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="flex min-w-0 flex-1 basis-40 items-center gap-2">
          <Link
            to={`/item/${row.slug}`}
            className="truncate text-[14px] underline-offset-4 hover:underline"
          >
            {row.name}
          </Link>
          {!row.live && <Tag>Paused</Tag>}
        </span>
        <span className="font-mono text-[13px] tabular-nums">
          {formatMoney(row.raisedMinor)}
          <span className="text-muted"> / {formatMoney(row.targetMinor)}</span>
        </span>
        <span className="font-mono text-[12px] text-muted tabular-nums">
          {row.contributorCount} {row.contributorCount === 1 ? 'backer' : 'backers'}
        </span>
      </div>
      <Bar
        percent={row.percent}
        fill={row.live ? 'orange' : 'grey'}
        label={`${row.name} is ${row.percent}% funded`}
      />
    </li>
  );
}

function ApplicationCard({ row }: { row: FundraiseApplicationRow }) {
  const review = useReviewFundraise();
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const decide = async (approve: boolean) => {
    setError(null);
    /* The server requires a note on rejection too — checking here keeps the
       error next to the field rather than as a toast after a round trip. */
    if (!approve && note.trim().length < 4) {
      setError('Say why it was turned down — the maker sees this.');
      return;
    }

    try {
      await review.mutateAsync({ slug: row.slug, approve, note: note.trim() || undefined });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'That did not go through');
    }
  };

  return (
    <li>
      <Panel className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[17px]">
              <Link to={`/item/${row.slug}`} className="underline-offset-4 hover:underline">
                {row.name}
              </Link>
            </h3>
            <Meta className="mt-1.5">
              <Avatar user={row.submittedBy} size="xs" />
              <span>
                {row.submittedBy.name}
                {row.submittedBy.verified && (
                  <VerifiedMark name={row.submittedBy.name} className="ml-1" />
                )}
              </span>
              · applied {relativeTime(row.appliedAt)}
            </Meta>
          </div>
          <p className="shrink-0 font-mono text-xl tracking-[-0.03em] tabular-nums">
            {formatMoney(row.targetMinor)}
          </p>
        </div>

        <dl className="grid gap-4 border-t border-line pt-4 text-sm leading-relaxed sm:grid-cols-2">
          <Field label="What the money is for" value={row.application.purpose} />
          <Field label="How it will be spent" value={row.application.useOfFunds} />
          <Field label="Over what period" value={row.application.timeline} />
          <Field label="Contact" value={row.application.contact} />
        </dl>

        <div className="space-y-3 border-t border-line pt-4">
          <Textarea
            label="Note to the maker"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={300}
            placeholder="Required if you turn it down — they see this."
          />
          {error && <ErrorNote>{error}</ErrorNote>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" loading={review.isPending} onClick={() => void decide(true)}>
              Approve
            </Button>
            <Button
              size="sm"
              variant="danger"
              loading={review.isPending}
              onClick={() => void decide(false)}
            >
              Turn down
            </Button>
          </div>
        </div>
      </Panel>
    </li>
  );
}

function Field({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-pretty">{value || '—'}</dd>
    </div>
  );
}
