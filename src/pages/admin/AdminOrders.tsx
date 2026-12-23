import { useState } from 'react';
import {
  Button,
  Empty,
  ErrorNote,
  LoadError,
  Loading,
  Meta,
  PageCount,
  Rows,
  Tabs,
  Tag,
  type Tone,
} from '@/components/admin/ui';
import { useAdminOrders, useAdvanceOrder } from '@/hooks/useAdmin';
import { formatMoney, orderStatusLabel } from '@/lib/utils';
import type { AdminOrder, OrderStatus } from '@/types';

const FILTERS: { value: string; label: string }[] = [
  { value: 'paid', label: 'To post' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'awaiting_payment', label: 'Unpaid' },
  { value: '', label: 'All' },
];

/** The only forward move available from each state. */
const ADVANCE: Partial<Record<OrderStatus, { next: OrderStatus; label: string }>> = {
  paid: { next: 'shipped', label: 'Mark shipped' },
  shipped: { next: 'delivered', label: 'Mark delivered' },
};

const TONES: Record<OrderStatus, Tone> = {
  awaiting_payment: 'neutral',
  paid: 'orange',
  shipped: 'blue',
  delivered: 'green',
  cancelled: 'neutral',
};

const dateOf = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

/**
 * Fulfilment.
 *
 * Defaults to paid-and-unposted, because that is the only view with work in it
 * — an order list that opens on "all" makes you filter before you can start.
 */
export function AdminOrders() {
  const [status, setStatus] = useState('paid');
  const { data: orders, isLoading, error, refetch } = useAdminOrders(status);

  return (
    <div className="space-y-4">
      {orders && (
        <PageCount>
          {orders.meta.total} {orders.meta.total === 1 ? 'order' : 'orders'}
        </PageCount>
      )}
      <Tabs label="Orders to show" value={status} options={FILTERS} onChange={setStatus} />

      {isLoading ? (
        <Loading className="h-28" />
      ) : !orders ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : orders.data.length ? (
        <>
          <Rows>
            {orders.data.map((order) => (
              <li key={order.id}>
                <OrderRow order={order} />
              </li>
            ))}
          </Rows>
          <p className="font-mono text-[12px] text-muted">
            Showing {orders.data.length} of {orders.meta.total}
          </p>
        </>
      ) : (
        <Empty
          title="No orders here"
          description={
            status === 'paid'
              ? 'Everything paid for has been posted.'
              : 'Nothing matches that filter yet.'
          }
        />
      )}
    </div>
  );
}

function OrderRow({ order }: { order: AdminOrder }) {
  const advance = useAdvanceOrder();
  const [error, setError] = useState<string | null>(null);
  const step = ADVANCE[order.status];

  const move = async () => {
    if (!step) return;
    setError(null);
    try {
      await advance.mutateAsync({ reference: order.reference, status: step.next });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'That did not go through');
    }
  };

  return (
    <article className="space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 basis-64">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-mono text-[14px] tracking-normal">{order.reference}</h2>
            <Tag tone={TONES[order.status]}>{orderStatusLabel(order.status)}</Tag>
          </div>
          <Meta className="mt-1">
            {dateOf(order.createdAt)} · {order.buyer?.name ?? order.email}
          </Meta>
          <p className="mt-2 text-[13px] text-[#c4c4c4]">
            {order.shippingAddress.fullName}, {order.shippingAddress.line1},{' '}
            {order.shippingAddress.city} {order.shippingAddress.postcode},{' '}
            {order.shippingAddress.country}
          </p>
          <ul className="mt-1.5 space-y-0.5 text-[13px] text-muted">
            {order.lines.map((line) => (
              <li key={line.sku}>
                <span className="font-mono">{line.quantity} ×</span> {line.name}
                {line.size ? ` (${line.size})` : ''}
                {line.sellerId ? '' : ', Deck stock'}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
          <p className="font-mono text-[17px] tabular-nums">
            {formatMoney(order.totalMinor, order.currency)}
          </p>
          <Meta>
            {order.sellerCount > 0
              ? `${order.sellerCount} ${order.sellerCount === 1 ? 'maker' : 'makers'}`
              : 'Deck stock'}
          </Meta>
          {step && (
            <Button
              size="sm"
              className="mt-2"
              onClick={() => void move()}
              loading={advance.isPending}
            >
              {step.label}
            </Button>
          )}
        </div>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
    </article>
  );
}
