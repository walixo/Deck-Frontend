import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button,
  Empty,
  ErrorNote,
  Facts,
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
  Tag,
} from '@/components/admin/ui';
import { Avatar } from '@/components/ui/Avatar';
import { Textarea } from '@/components/ui/Field';
import { VerifiedMark } from '@/components/ui/VerifiedMark';
import { useAcquisitionQueue, useReviewAcquisition } from '@/hooks/useAcquisitions';
import { formatMoney, formatNumber, relativeTime } from '@/lib/utils';
import { ASSET_LABELS, type AcquisitionDetail, type AcquisitionSummary } from '@/types';

/**
 * The acquisitions desk.
 *
 * Approving a listing is the second-most consequential yes/no in the admin area
 * after a fundraise: it puts Deck's name beside somebody's asking price and
 * invites strangers to negotiate a purchase against it. Everything the seller
 * wrote is on the card, so the decision never needs a second tab.
 *
 * The ledger sits above the queue for the same reason it does on the fundraise
 * page — deciding on a new listing is easier next to what is already live and
 * what has actually closed.
 */
export function AdminAcquisitions() {
  const { data, isLoading, error, refetch } = useAcquisitionQueue();

  return (
    <div className="space-y-8">
      {data && <PageCount>{data.pending.length} waiting</PageCount>}
      <PageIntro>
        Products listed for sale, and every offer running against them. Approving one puts it on the
        public board immediately
        {data ? ` — Deck takes ${data.totals.feePercent}% of whatever the seller accepts` : ''}.
      </PageIntro>

      {isLoading ? (
        <Loading className="h-52" />
      ) : !data ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          <StatStrip
            stats={[
              { label: 'Listed value, live', value: formatMoney(data.totals.listedMinor) },
              { label: 'Sold through Deck', value: formatMoney(data.totals.soldMinor) },
              {
                label: `Deck earned at ${data.totals.feePercent}%`,
                value: formatMoney(data.totals.earnedMinor),
              },
              { label: 'Open offers', value: formatNumber(data.totals.openBids) },
            ]}
          />

          <Section title="Waiting on a decision" count={data.pending.length}>
            {data.pending.length ? (
              <ul className="space-y-4">
                {data.pending.map((listing) => (
                  <ApplicationCard key={listing.id} listing={listing} />
                ))}
              </ul>
            ) : (
              <Empty
                title="Nothing waiting"
                description="No maker is currently asking to list a product for sale."
              />
            )}
          </Section>

          {data.live.length > 0 && (
            <Section title="Live on the board" count={data.live.length}>
              <Rows>
                {data.live.map((listing) => (
                  <LedgerRow key={listing.id} listing={listing} />
                ))}
              </Rows>
            </Section>
          )}

          {data.sold.length > 0 && (
            <Section title="Sold" count={data.sold.length}>
              <Rows>
                {data.sold.map((listing) => (
                  <LedgerRow key={listing.id} listing={listing} sold />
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
 * One live or closed listing, compact.
 *
 * A ledger to scan, not a queue to act on — so the only thing called out is the
 * commission, which is the number this page exists to keep track of.
 */
function LedgerRow({ listing, sold = false }: { listing: AcquisitionSummary; sold?: boolean }) {
  const feeMinor = sold
    ? Math.round((listing.soldMinor * listing.feePercent) / 100)
    : listing.feeMinor;

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4">
      <Link
        to={`/acquisitions/${listing.slug}`}
        className="min-w-0 flex-1 basis-40 truncate text-[14px] underline-offset-4 hover:underline"
      >
        {listing.item?.name ?? listing.slug}
      </Link>
      {sold ? (
        <Tag tone="green">Sold</Tag>
      ) : (
        listing.bidCount > 0 && (
          <Meta>
            {listing.bidCount} {listing.bidCount === 1 ? 'offer' : 'offers'}
            {listing.highestBidMinor > 0 && ` · high ${formatMoney(listing.highestBidMinor)}`}
          </Meta>
        )
      )}
      <span className="font-mono text-[13px] tabular-nums">
        {formatMoney(sold ? listing.soldMinor : listing.askingMinor)}
      </span>
      <Meta>Deck {formatMoney(feeMinor)}</Meta>
    </li>
  );
}

function ApplicationCard({ listing }: { listing: AcquisitionDetail }) {
  const review = useReviewAcquisition();
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const decide = async (approve: boolean) => {
    setError(null);
    /* The server requires a note either way — checking here keeps the message
       next to the field rather than as an error after a round trip. */
    if (note.trim().length < 4) {
      setError('Say why — the seller sees this.');
      return;
    }

    try {
      await review.mutateAsync({ slug: listing.slug, approve, note: note.trim() });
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
              <Link
                to={`/acquisitions/${listing.slug}`}
                className="underline-offset-4 hover:underline"
              >
                {listing.item?.name ?? listing.slug}
              </Link>
            </h3>
            <Meta className="mt-1.5">
              {listing.seller && <Avatar user={listing.seller} size="xs" />}
              <span>{listing.seller?.name}</span>
              {listing.seller?.verified && <VerifiedMark name={listing.seller.name} />}
              <span>· applied {relativeTime(listing.appliedAt)}</span>
            </Meta>
          </div>
          <div className="shrink-0 sm:text-right">
            <p className="font-mono text-xl tracking-[-0.03em] tabular-nums">
              {formatMoney(listing.askingMinor, listing.currency)}
            </p>
            <p className="mt-0.5 font-mono text-[12px] text-muted">
              {listing.negotiable ? 'Open to offers' : 'Firm'} · Deck{' '}
              {formatMoney(listing.feeMinor)}
            </p>
          </div>
        </div>

        <Facts
          facts={[
            { label: 'Revenue a month', value: formatMoney(listing.monthlyRevenueMinor) },
            { label: 'Costs a month', value: formatMoney(listing.monthlyCostMinor) },
            { label: 'Active users', value: formatNumber(listing.activeUsers) },
          ]}
        />

        <div>
          <h4 className="text-[12px] tracking-normal text-muted">Why they are selling</h4>
          <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-pretty">
            {listing.reason}
          </p>
        </div>
        <div>
          <h4 className="text-[12px] tracking-normal text-muted">Included</h4>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {listing.assets.map((asset) => (
              <Tag key={asset}>{ASSET_LABELS[asset]}</Tag>
            ))}
          </div>
        </div>
        {listing.notes && <Note>{listing.notes}</Note>}

        <div className="space-y-3 border-t border-line pt-4">
          <Textarea
            label="Note to the seller"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={300}
            placeholder="Looks straight — approved"
            hint="Needed either way."
          />
          {error && <ErrorNote>{error}</ErrorNote>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" loading={review.isPending} onClick={() => void decide(true)}>
              Approve listing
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
