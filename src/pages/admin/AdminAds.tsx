import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button,
  Empty,
  ErrorNote,
  LoadError,
  Loading,
  Meta,
  PageCount,
  Panel,
  Section,
  Tag,
} from '@/components/admin/ui';
import { Avatar } from '@/components/ui/Avatar';
import { Textarea } from '@/components/ui/Field';
import { usePendingAds, usePullAd, useReviewAd, useRunningAds } from '@/hooks/useAds';
import { formatMoney, profilePath } from '@/lib/utils';
import type { AdCampaign } from '@/types';

/**
 * Ads, before and after money moves.
 *
 * The review queue first: nothing in it has been paid for — approval is what
 * makes a campaign payable. That ordering means rejecting costs Deck nothing
 * and owes the advertiser nothing, so it can be worked honestly rather than
 * with one eye on a refund.
 *
 * Below it, what has been paid for and not finished, where a campaign that
 * review let through can still be pulled.
 */
export function AdminAds() {
  return (
    <div className="space-y-8">
      <ReviewQueue />
      <RunningList />
    </div>
  );
}

function ReviewQueue() {
  const { data: pending, isLoading, error, refetch } = usePendingAds();

  return (
    <Section
      title="Waiting for review"
      count={pending?.length}
      description="Nothing here has been paid for. Approving an ad is what lets the advertiser pay."
    >
      {pending && <PageCount>{pending.length} waiting</PageCount>}
      {isLoading ? (
        <Loading rows={2} className="h-48" />
      ) : !pending ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : pending.length ? (
        <ul className="space-y-4">
          {pending.map((campaign) => (
            <li key={campaign.id}>
              <ReviewCard campaign={campaign} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty
          title="No ads waiting"
          description="Campaigns makers submit will appear here before anything is charged."
        />
      )}
    </Section>
  );
}

function ReviewCard({ campaign }: { campaign: AdCampaign }) {
  const review = useReviewAd();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const act = async (approve: boolean) => {
    setError(null);
    try {
      await review.mutateAsync({
        reference: campaign.reference,
        approve,
        reason: reason.trim() || undefined,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'That did not go through');
    }
  };

  return (
    <Panel>
      <article className="space-y-4 p-4 sm:p-5">
        {/* Shown the way a reader will see it, so review is of the actual ad. */}
        <div className="rounded-xl border border-dashed border-[#3a3a3a] p-4">
          <p className="mb-3 font-mono text-[12px] text-muted">
            Sponsored{campaign.item ? ` · ${campaign.item.name}` : ''}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {(campaign.imageUrl ?? campaign.item?.logoUrl) && (
              <img
                src={campaign.imageUrl ?? campaign.item?.logoUrl}
                alt=""
                className="size-14 shrink-0 rounded-xl border border-line object-cover"
              />
            )}
            <div className="min-w-0 flex-1 basis-48">
              <h3 className="text-[16px]">{campaign.headline}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted text-pretty">{campaign.body}</p>
            </div>
            <span className="shrink-0 rounded-[10px] bg-surface-2 px-3.5 py-2 text-[13px]">
              {campaign.ctaLabel}
            </span>
          </div>
        </div>

        <Meta className="gap-x-4">
          {campaign.advertiser && (
            <Link
              to={profilePath(campaign.advertiser.username)}
              className="flex items-center gap-2 font-sans text-[13px] text-body underline-offset-4 hover:underline"
            >
              <Avatar user={campaign.advertiser} size="xs" />
              {campaign.advertiser.name}
            </Link>
          )}
          <span>
            {campaign.placement} · {campaign.days} days ·{' '}
            <span className="text-body">{formatMoney(campaign.priceMinor, campaign.currency)}</span>
          </span>
          {campaign.item && (
            <Link
              to={`/item/${campaign.item.slug}`}
              className="underline underline-offset-4 hover:text-body"
            >
              Links to {campaign.item.slug}
            </Link>
          )}
        </Meta>

        {rejecting ? (
          <div className="space-y-3">
            <Textarea
              label="Why is this not running?"
              rows={2}
              maxLength={400}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              hint="Shown to the advertiser. Nothing has been charged."
            />
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="danger"
                onClick={() => void act(false)}
                disabled={reason.trim().length < 4}
                loading={review.isPending}
              >
                Send rejection
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setRejecting(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => void act(true)} loading={review.isPending}>
              Approve for payment
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setRejecting(true)}>
              Reject
            </Button>
          </div>
        )}

        {error && <ErrorNote>{error}</ErrorNote>}
      </article>
    </Panel>
  );
}

function RunningList() {
  const { data: running, isLoading, error, refetch } = useRunningAds();

  return (
    <Section title="Running and booked" count={running?.length} description="Paid for.">
      {isLoading ? (
        <Loading rows={1} className="h-28" />
      ) : !running ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : running.length ? (
        <ul className="space-y-3">
          {running.map((campaign) => (
            <li key={campaign.id}>
              <RunningCard campaign={campaign} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty
          title="Nothing running"
          description="Paid campaigns show here from payment until their last day."
        />
      )}
    </Section>
  );
}

const dayOf = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/**
 * One paid campaign, with the one thing staff can still do to it.
 *
 * Pulling asks for a reason, because the advertiser sees it and the audit
 * trail keeps it — and says plainly that it refunds nothing, since that is the
 * part somebody pulling an ad in a hurry is most likely to assume.
 */
function RunningCard({ campaign }: { campaign: AdCampaign }) {
  const pull = usePullAd();
  const [pulling, setPulling] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    try {
      await pull.mutateAsync({ reference: campaign.reference, reason: reason.trim() });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'That did not go through');
    }
  };

  return (
    <Panel className="space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px]">{campaign.headline}</h3>
            <Tag tone={campaign.phase === 'scheduled' ? 'blue' : 'green'}>
              {campaign.phase === 'scheduled' ? 'Booked' : 'Running'}
            </Tag>
          </div>
          <Meta className="mt-1.5">
            {campaign.placement} · {dayOf(campaign.startAt)}–{dayOf(campaign.endAt)} ·{' '}
            {formatMoney(campaign.priceMinor, campaign.currency)}
            {campaign.advertiser && <> · {campaign.advertiser.name}</>}
          </Meta>
          <Meta className="mt-1">
            <span>
              <span className="text-body tabular-nums">{campaign.impressions}</span> shown ·{' '}
              <span className="text-body tabular-nums">{campaign.clicks}</span> clicks
            </span>
          </Meta>
        </div>

        {!pulling && (
          <Button size="sm" variant="secondary" onClick={() => setPulling(true)}>
            Pull this ad
          </Button>
        )}
      </div>

      {pulling && (
        <div className="space-y-3 border-t border-line pt-4">
          <Textarea
            label="Why is it coming down?"
            rows={2}
            maxLength={400}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            hint="Shown to the advertiser. This does not refund them — return any unused days from the Bachs dashboard."
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="danger"
              onClick={() => void submit()}
              disabled={reason.trim().length < 4}
              loading={pull.isPending}
            >
              Pull it now
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setPulling(false)}>
              Keep it running
            </Button>
          </div>
        </div>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}
    </Panel>
  );
}
