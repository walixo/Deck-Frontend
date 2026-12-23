import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MonthlyChart } from '@/components/admin/BarChart';
import { ALL_ITEMS, waitingCount } from '@/components/admin/nav';
import {
  Bar,
  Change,
  LoadError,
  Loading,
  PageCount,
  Panel,
  StatStrip,
  Tabs,
} from '@/components/admin/ui';
import { useAdminInsights, useAdminOverview } from '@/hooks/useAdmin';
import { formatMoney, formatNumber, orderStatusLabel } from '@/lib/utils';
import type { AdminInsights, AdminOverview as Overview, InsightKey, OrderStatus } from '@/types';

const VS = 'vs previous 30 days';

/**
 * The dashboard's front page.
 *
 * The first figure is the work waiting, because it is the only one that asks
 * anything of whoever is reading; the queues themselves are listed below the
 * chart, each a link to where it is dealt with. Everything else is context.
 *
 * Two requests, and they fail apart: if the history cannot be loaded the queues
 * and totals still can.
 */
export function AdminOverview() {
  const overview = useAdminOverview();
  const insights = useAdminInsights();

  if (overview.isLoading || insights.isLoading) return <Loading rows={3} className="h-40" />;
  if (!overview.data) {
    return <LoadError error={overview.error} onRetry={() => void overview.refetch()} />;
  }

  const { data } = overview;
  const metrics = insights.data?.metrics;
  const queues = ALL_ITEMS.filter((item) => item.queue || (item.waiting && insights.data))
    .map((item) => ({ item, count: waitingCount(item, data, insights.data) }))
    .sort((a, b) => b.count - a.count);
  const waiting = queues.reduce((sum, queue) => sum + queue.count, 0);

  return (
    <div className="space-y-6">
      <PageCount>{waiting ? `${waiting} waiting` : 'All clear'}</PageCount>

      <StatStrip
        stats={[
          {
            label: 'Waiting on you',
            value: waiting,
            note: waiting ? (
              <a href="#waiting" className="text-accent underline-offset-4 hover:underline">
                See the queues
              </a>
            ) : (
              'Nothing in any queue'
            ),
          },
          ...(metrics
            ? [
                {
                  label: 'Collected',
                  value: formatMoney(metrics.collected.days30.current, data.currency),
                  note: <Change span={metrics.collected.days30} note={VS} />,
                },
                {
                  label: 'New people',
                  value: metrics.people.days30.current,
                  note: <Change span={metrics.people.days30} note={VS} />,
                },
                {
                  label: 'New launches',
                  value: metrics.launches.days30.current,
                  note: <Change span={metrics.launches.days30} note={VS} />,
                },
              ]
            : [
                {
                  label: 'Collected, all time',
                  value: formatMoney(data.money.grossMinor, data.currency),
                },
              ]),
        ]}
      />

      {insights.data ? (
        <History insights={insights.data} />
      ) : (
        <LoadError error={insights.error} onRetry={() => void insights.refetch()} />
      )}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel className="p-4 sm:p-5">
          <h2 id="waiting" className="scroll-mt-6 text-[13px] text-muted">
            Waiting on you
          </h2>
          <p className="mt-1 font-mono text-2xl font-medium tracking-[-0.03em] tabular-nums">
            {waiting} <span className="text-[13px] font-normal text-muted">across all queues</span>
          </p>
          <ul className="mt-4 space-y-0.5">
            {queues.map(({ item, count }) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="-mx-2 grid grid-cols-[8.75rem_1fr_2.25rem] items-center gap-3 rounded-[10px] px-2 py-2 hover:bg-surface-2"
                >
                  <span className="truncate font-mono text-[12px] uppercase text-[#c4c4c4]">
                    {item.label}
                  </span>
                  <Bar percent={(count / Math.max(1, queues[0].count)) * 100} fill="blue" />
                  <span className="text-right font-mono text-[13px] tabular-nums">{count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="space-y-6">
          {insights.data && <OrderStatuses insights={insights.data} />}
          <Totals data={data} />
        </div>
      </div>
    </div>
  );
}

const METRICS: { value: InsightKey; label: string; title: string }[] = [
  { value: 'collected', label: 'Collected', title: 'Collected from shop orders' },
  { value: 'orders', label: 'Orders', title: 'Paid shop orders' },
  { value: 'people', label: 'People', title: 'New accounts' },
  { value: 'launches', label: 'Launches', title: 'New launches' },
];

function History({ insights }: { insights: AdminInsights }) {
  const [key, setKey] = useState<InsightKey>('collected');
  const metric = insights.metrics[key];
  const format = (value: number) =>
    key === 'collected' ? formatMoney(value, insights.currency) : value.toLocaleString();

  return (
    <Panel className="p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div>
          <h2 className="text-[13px] text-muted">
            {METRICS.find((entry) => entry.value === key)!.title}
          </h2>
          <p className="mt-1 font-mono text-2xl font-medium tracking-[-0.03em] tabular-nums">
            {format(metric.total)}
          </p>
          <div className="mt-1.5">
            <Change span={metric.year} note="12 months, vs the year before" />
          </div>
        </div>
        <dl className="grid w-full grid-cols-3 gap-2 sm:w-auto">
          {(
            [
              ['30 days', metric.days30],
              ['90 days', metric.days90],
              ['180 days', metric.days180],
            ] as const
          ).map(([label, span]) => (
            <div key={label} className="rounded-xl bg-surface-2 px-3 py-2 sm:w-28">
              <dt className="font-mono text-[12px] text-[#b4b4b4]">{label}</dt>
              <dd className="mt-1">
                <Change span={span} />
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-4">
        <Tabs label="What to chart" value={key} options={METRICS} onChange={setKey} />
      </div>
      <div className="mt-2 sm:px-3">
        <MonthlyChart
          label={`${METRICS.find((entry) => entry.value === key)!.title}, by month`}
          months={insights.months}
          values={metric.months}
          format={format}
        />
      </div>
    </Panel>
  );
}

const STATUS_FILL: Record<OrderStatus, 'orange' | 'blue' | 'green' | 'grey'> = {
  awaiting_payment: 'grey',
  paid: 'orange',
  shipped: 'blue',
  delivered: 'green',
  cancelled: 'grey',
};

function OrderStatuses({ insights }: { insights: AdminInsights }) {
  const total = insights.ordersByStatus.reduce((sum, row) => sum + row.count, 0);
  const top = Math.max(1, ...insights.ordersByStatus.map((row) => row.count));
  return (
    <Panel className="p-4 sm:p-5">
      <h2 className="text-[13px] text-muted">Orders by status</h2>
      <p className="mt-1 font-mono text-2xl font-medium tracking-[-0.03em] tabular-nums">
        {total.toLocaleString()}{' '}
        <span className="text-[13px] font-normal text-muted">all time</span>
      </p>
      <ul className="mt-4 space-y-4">
        {insights.ordersByStatus.map((row) => (
          <li key={row.status} className="grid grid-cols-[8.75rem_1fr_2.25rem] items-center gap-3">
            <span className="truncate font-mono text-[12px] uppercase text-[#c4c4c4]">
              {orderStatusLabel(row.status)}
            </span>
            <Bar percent={(row.count / top) * 100} fill={STATUS_FILL[row.status]} />
            <span className="text-right font-mono text-[13px] tabular-nums">{row.count}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Totals({ data }: { data: Overview }) {
  const { queues, money, catalogue, people, currency, feePercent } = data;
  const rows: { label: string; note?: string; value: string }[] = [
    {
      label: 'Collected',
      note: `${money.paidOrders} paid ${money.paidOrders === 1 ? 'order' : 'orders'}`,
      value: formatMoney(money.grossMinor, currency),
    },
    {
      label: 'Deck’s fee',
      note: feePercent > 0 ? `${feePercent}% on goods` : 'switched off',
      value: formatMoney(money.platformFeeMinor, currency),
    },
    {
      label: 'Owed to sellers',
      note: `${queues.sellersOwed} ${queues.sellersOwed === 1 ? 'seller' : 'sellers'}`,
      value: formatMoney(queues.totalOwedMinor, currency),
    },
    { label: 'Fundraise contributions', value: formatNumber(money.contributions) },
    { label: 'Launches', value: formatNumber(catalogue.launches) },
    { label: 'Open raises', value: formatNumber(catalogue.openRaises) },
    { label: 'Live shop listings', value: formatNumber(catalogue.liveListings) },
    { label: 'Comments', value: formatNumber(catalogue.comments) },
    { label: 'People', value: formatNumber(people.users) },
    { label: 'Admins', value: formatNumber(people.admins) },
  ];
  return (
    <Panel className="p-4 sm:p-5">
      <h2 className="text-[13px] text-muted">All time</h2>
      <dl className="mt-2 divide-y divide-line">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-[13px]">
              {row.label}
              {row.note && (
                <span className="ml-2 font-mono text-[12px] text-muted">{row.note}</span>
              )}
            </dt>
            <dd className="font-mono text-[13px] tabular-nums">{row.value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}
