import { Link } from 'react-router-dom';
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
  Rows,
  StatStrip,
  Tag,
  type Tone,
} from '@/components/admin/ui';
import { Avatar } from '@/components/ui/Avatar';
import { useOwed, useRunTransfers } from '@/hooks/useSeller';
import { formatMoney, profilePath } from '@/lib/utils';
import type { OwedMeta, OwedRow, PayoutAccountStatus } from '@/types';

const ACCOUNT: Record<PayoutAccountStatus, { label: string; tone: Tone }> = {
  active: { label: 'Paid automatically', tone: 'green' },
  pending: { label: 'Onboarding', tone: 'neutral' },
  none: { label: 'No payout account', tone: 'orange' },
};

/**
 * Who Deck owes, and whether the money can move.
 *
 * Transfers to sellers' Bachs sub-accounts run on their own every hour. Staff
 * no longer record bank transfers by hand — the only way a payout row is
 * written now is by the transfer run, against a transfer Bachs made. This page
 * is for seeing where money is stuck: a seller with no payout account, or a
 * balance still inside the refund hold, and nothing staff can do about either
 * but wait or nudge. "Run now" exists for the day you would rather not wait an
 * hour.
 */
export function Disbursements() {
  const { data: owed, isLoading, error, refetch } = useOwed();
  const run = useRunTransfers();

  return (
    <div className="space-y-6">
      {owed && (
        <PageCount>
          {owed.meta.sellers} {owed.meta.sellers === 1 ? 'seller' : 'sellers'} owed
        </PageCount>
      )}
      <PageIntro
        action={
          <Button onClick={() => run.mutate()} loading={run.isPending}>
            Run transfers now
          </Button>
        }
      >
        Everyone Deck currently owes. Cleared balances go to each seller’s payout account
        automatically, every hour. Sales are held{' '}
        {owed ? `${owed.meta.holdDays} days` : 'for a while'} first to cover refunds.
      </PageIntro>

      {run.isError && <ErrorNote>{run.error.message}</ErrorNote>}
      {run.data && (
        <Note>
          <span role="status">
            {run.data.sent} sent · {run.data.retried} retried · {run.data.failed} refused ·{' '}
            {run.data.awaitingAccount} waiting on a payout account
          </span>
        </Note>
      )}

      {isLoading ? (
        <Loading rows={4} className="h-20" />
      ) : !owed ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : owed.data.length ? (
        <>
          <StatStrip
            stats={[
              {
                label: 'Owed',
                value: formatMoney(owed.meta.totalOwedMinor, owed.meta.currency),
                note: `Across ${owed.meta.sellers} ${owed.meta.sellers === 1 ? 'seller' : 'sellers'}`,
              },
              {
                label: 'Cleared',
                value: formatMoney(owed.meta.totalAvailableMinor, owed.meta.currency),
                note: 'Can be sent now',
              },
            ]}
          />
          <Rows>
            {owed.data.map((row) => (
              <li key={row.sellerId}>
                <OwedCard row={row} meta={owed.meta} />
              </li>
            ))}
          </Rows>
        </>
      ) : (
        <Empty
          title="Nobody is owed anything"
          description="Every seller's balance is settled. New sales and contributions will show up here."
        />
      )}
    </div>
  );
}

/** Why this balance has not gone out, in the order a seller would ask. */
function waitingOn(row: OwedRow, meta: OwedMeta): string | null {
  if (row.availableMinor <= 0) return `All inside the ${meta.holdDays}-day hold`;
  if (row.payoutAccount === 'none') return 'Waiting for them to set up payouts';
  if (row.payoutAccount === 'pending') return 'Waiting on Bachs to switch on transfers';
  if (row.availableMinor < meta.minTransferMinor) {
    return `Under the ${formatMoney(meta.minTransferMinor, row.currency)} minimum — waits for the next sale`;
  }
  return null;
}

function OwedCard({ row, meta }: { row: OwedRow; meta: OwedMeta }) {
  const account = ACCOUNT[row.payoutAccount];
  const reason = waitingOn(row, meta);
  const heldMinor = row.owedMinor - row.availableMinor;

  return (
    <div className="flex flex-wrap items-start gap-x-4 gap-y-3 p-4">
      {row.seller ? (
        <Avatar user={row.seller} size="sm" />
      ) : (
        <span
          aria-hidden="true"
          className="flex size-8 items-center justify-center rounded-full bg-surface-2 font-mono text-xs"
        >
          ?
        </span>
      )}

      <div className="min-w-0 flex-1 basis-56">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[14px]">
            {row.seller ? (
              <Link
                to={profilePath(row.seller.username)}
                className="underline-offset-4 hover:underline"
              >
                {row.seller.name}
              </Link>
            ) : (
              'Unknown seller'
            )}
          </p>
          <Tag tone={account.tone}>{account.label}</Tag>
        </div>
        <Meta className="mt-0.5 break-all">{row.email ?? '—'}</Meta>
        <Meta className="mt-2">
          Earned {formatMoney(row.earnedMinor, row.currency)} · paid{' '}
          {formatMoney(row.paidOutMinor, row.currency)}
          {heldMinor > 0 && <> · held {formatMoney(heldMinor, row.currency)}</>}
        </Meta>
        {reason && <p className="mt-1 text-[13px] text-[#c4c4c4]">{reason}</p>}
      </div>

      <div className="shrink-0 sm:text-right">
        <p className="font-mono text-[17px] tabular-nums">
          {formatMoney(row.owedMinor, row.currency)}
        </p>
        <p className="font-mono text-[12px] text-muted tabular-nums">
          {formatMoney(row.availableMinor, row.currency)} cleared
        </p>
      </div>
    </div>
  );
}
