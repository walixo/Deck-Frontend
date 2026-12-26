import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button,
  Empty,
  ErrorNote,
  Facts,
  LoadError,
  Loading,
  PageCount,
  PageIntro,
  Panel,
  Tag,
} from '@/components/admin/ui';
import { Avatar } from '@/components/ui/Avatar';
import { Textarea } from '@/components/ui/Field';
import { usePendingListings, useReviewListing } from '@/hooks/useSeller';
import { formatMoney, MERCH_CATEGORY_LABELS, profilePath } from '@/lib/utils';
import type { MerchProduct } from '@/types';

/**
 * The review queue.
 *
 * Everything a maker submits waits here, oldest first — a queue worked from the
 * back would leave the earliest submission waiting longest, which is the one
 * thing a queue is supposed to prevent.
 *
 * Approving is one click. Rejecting asks for a reason, because the reason is
 * shown to the seller on their own shop page: a listing that silently fails
 * gives them nothing to fix.
 */
export function AdminListings() {
  const { data: pending, isLoading, error, refetch } = usePendingListings();

  return (
    <div className="space-y-6">
      {pending && <PageCount>{pending.length} waiting</PageCount>}
      <PageIntro>
        Shop listings makers have submitted, oldest first. Approving one puts it on sale straight
        away.
      </PageIntro>
      {isLoading ? (
        <Loading className="h-48" />
      ) : !pending ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : pending.length ? (
        <ul className="space-y-4">
          {pending.map((product) => (
            <li key={product.id}>
              <ReviewCard product={product} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty
          title="Nothing waiting for review"
          description="Every listing makers have submitted is either live or already dealt with."
        />
      )}
    </div>
  );
}

function ReviewCard({ product }: { product: MerchProduct }) {
  const review = useReviewListing();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const act = async (approve: boolean) => {
    setError(null);
    try {
      await review.mutateAsync({ id: product.id, approve, reason: reason.trim() || undefined });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'That did not go through');
    }
  };

  return (
    <Panel>
      <article className="space-y-4 p-4 sm:p-5">
        <div className="flex gap-4">
          {product.images[0] ? (
            <img
              src={product.images[0]}
              alt=""
              className="size-20 shrink-0 rounded-xl border border-line object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-surface-2 font-mono text-lg text-muted"
            >
              {product.name.slice(0, 2).toUpperCase()}
            </span>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[17px]">{product.name}</h2>
              <Tag>{MERCH_CATEGORY_LABELS[product.category] ?? product.category}</Tag>
            </div>
            <p className="mt-1 text-sm text-muted text-pretty">{product.tagline}</p>
            {product.seller && (
              <Link
                to={profilePath(product.seller.username)}
                className="mt-2.5 inline-flex items-center gap-2 text-[13px] underline-offset-4 hover:underline"
              >
                <Avatar user={product.seller} size="xs" />
                {product.seller.name}
              </Link>
            )}
          </div>
        </div>

        <Facts
          facts={[
            { label: 'Price', value: formatMoney(product.priceMinor, product.currency) },
            { label: 'Variants', value: product.variants.length },
            { label: 'In stock', value: product.totalStock },
          ]}
        />

        {/* The full description matters here — it is the thing being reviewed. */}
        <p className="border-t border-line pt-4 whitespace-pre-line text-sm leading-relaxed text-[#c4c4c4] text-pretty">
          {product.description}
        </p>

        {rejecting ? (
          <div className="space-y-3">
            <Textarea
              label="Why is this not going live?"
              rows={2}
              maxLength={400}
              autoFocus
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              hint="Shown to the seller, so tell them what to change"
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
              Approve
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
