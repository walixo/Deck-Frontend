import { ArrowDownIcon, ArrowUpIcon } from '@heroicons/react/24/outline';
import { useContext, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/utils';
import type { InsightSpan } from '@/types';
import { CountSlot } from './context';

/*
 * The pieces every admin page is built from. One panel, one table, one tag, one
 * way to show a number — so a new section looks like the others by default.
 */

/* --------------------------------------------------------------- buttons -- */

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-edge text-canvas hover:bg-white',
  secondary: 'border border-[var(--glass-edge)] bg-surface-2 text-body hover:bg-deep',
  danger: 'border border-danger/40 bg-danger/10 text-danger hover:bg-danger/20',
  ghost: 'text-muted hover:bg-surface-2 hover:text-body',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'sm' | 'md';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  type = 'button',
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-[13px] font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45',
        size === 'sm' ? 'h-9 px-3.5' : 'h-10 px-4',
        VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="size-3.5 animate-spin rounded-full border border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}

/* ------------------------------------------------------------ page frame -- */

/** The small mono count beside the title in the top bar. */
export function PageCount({ children }: { children: ReactNode }) {
  const slot = useContext(CountSlot);
  return slot ? createPortal(children, slot) : null;
}

/** What the page is for, with its main action opposite. */
export function PageIntro({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <p className="max-w-2xl text-sm leading-relaxed text-muted text-pretty">{children}</p>
      {action}
    </div>
  );
}

export function Section({
  title,
  count,
  description,
  action,
  children,
}: {
  title: string;
  count?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="space-y-3">
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-baseline gap-2.5 text-[15px] tracking-[-0.01em]">
            {title}
            {count !== undefined && (
              <span className="font-mono text-[12px] tracking-normal text-muted tabular-nums">
                {count}
              </span>
            )}
          </h2>
          {description && (
            <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted text-pretty">
              {description}
            </p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('rounded-2xl border border-line bg-surface', className)}>{children}</div>
  );
}

/* --------------------------------------------------------------- numbers -- */

/**
 * A change against the period before, as a percentage.
 *
 * Says "New" when there was nothing before: a rise from zero has no percentage,
 * and inventing one would be the loudest number on the page.
 */
export function Change({ span, note }: { span: InsightSpan; note?: string }) {
  const { current, previous } = span;
  const percent = previous === 0 ? null : ((current - previous) / previous) * 100;
  const up = current > previous;
  const down = current < previous;
  const Arrow = up ? ArrowUpIcon : ArrowDownIcon;
  const shown =
    percent === null
      ? current === 0
        ? '0%'
        : 'New'
      : `${up ? '+' : ''}${Math.abs(percent) >= 100 ? Math.round(percent) : Number(percent.toFixed(1))}%`;

  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[12px]">
      <span
        className={cn(
          'inline-flex items-center gap-1 font-medium tabular-nums',
          up ? 'text-success' : down ? 'text-danger' : 'text-muted',
        )}
      >
        {shown}
        {(up || down) && <Arrow aria-hidden="true" strokeWidth={2} className="size-3" />}
      </span>
      {note && <span className="text-muted">{note}</span>}
    </span>
  );
}

const STRIP_COLUMNS: Record<number, string> = {
  2: 'grid-cols-2',
  3: 'grid-cols-2 sm:grid-cols-3',
  4: 'grid-cols-2 xl:grid-cols-4',
  5: 'grid-cols-2 xl:grid-cols-5',
  6: 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-6',
};

export interface StatEntry {
  label: string;
  value: ReactNode;
  /** A change, or a line of context. */
  note?: ReactNode;
}

/** Figures joined in one row, split by hairlines. */
export function StatStrip({ stats }: { stats: StatEntry[] }) {
  return (
    <dl
      className={cn(
        /* The lines are the container showing through one-pixel gaps, which
           draws them right at every width without counting rows. */
        'grid gap-px overflow-hidden rounded-2xl border border-line bg-line',
        STRIP_COLUMNS[stats.length] ?? 'grid-cols-2 xl:grid-cols-4',
      )}
    >
      {stats.map((stat, index) => (
        <div
          key={stat.label}
          className={cn(
            'flex min-w-0 flex-col bg-surface p-3.5 sm:p-4',
            /* An odd one out takes the whole last row on a phone. */
            stats.length % 2 === 1 && index === stats.length - 1 && 'max-sm:col-span-2',
            stats.length === 5 && index === 4 && 'sm:max-xl:col-span-2',
          )}
        >
          <dt className="text-[13px] text-muted">{stat.label}</dt>
          <dd className="mt-1 font-mono text-[17px] font-medium tracking-[-0.03em] text-body tabular-nums sm:text-2xl">
            {stat.value}
          </dd>
          {stat.note && (
            <dd className="mt-auto pt-4 font-mono text-[12px] leading-snug text-muted">
              {stat.note}
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}

/* ---------------------------------------------------------------- labels -- */

export type Tone = 'neutral' | 'orange' | 'blue' | 'green' | 'red' | 'strong';

const TONES: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-[#c4c4c4]',
  orange: 'bg-[#ff7a1a]/15 text-[#ffa35c]',
  blue: 'bg-[#00b8ff]/15 text-[#5ccfff]',
  green: 'bg-success/15 text-success',
  red: 'bg-danger/15 text-danger-soft',
  strong: 'bg-edge text-canvas',
};

export function Tag({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.04em]',
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

/** A line of facts under a title: reference, date, who. */
export function Meta({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[12px] text-muted',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Label-over-value pairs inside a card. */
export function Facts({ facts }: { facts: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
      {facts.map((fact) => (
        <div key={fact.label} className="min-w-0">
          <dt className="text-[12px] text-muted">{fact.label}</dt>
          <dd className="mt-0.5 break-words font-mono text-[13px] tabular-nums">{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* --------------------------------------------------------------- filters -- */

export function Tabs<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            'h-8 rounded-[9px] px-3 text-[13px] transition-colors duration-150',
            option.value === value
              ? 'bg-surface-2 text-body'
              : 'text-muted hover:bg-surface hover:text-body',
          )}
        >
          {option.label}
          {option.count ? (
            <span className="ml-1.5 font-mono text-[12px] text-muted tabular-nums">
              {option.count}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------- lists, tables -- */

/** Rows in one panel, split by hairlines. */
export function Rows({ children }: { children: ReactNode }) {
  return (
    <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">{children}</ul>
  );
}

export function Table({
  label,
  heads,
  minWidth = '34rem',
  children,
}: {
  label: string;
  heads: string[];
  minWidth?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      /* Focusable because it scrolls sideways on a phone. */
      tabIndex={0}
      className="overflow-x-auto rounded-2xl border border-line bg-surface"
    >
      <table
        style={{ minWidth }}
        className="w-full text-left text-[13px] [&_td]:px-4 [&_td]:py-2.5 [&_tbody_tr:hover]:bg-white/[0.02] [&_tbody_tr]:border-t [&_tbody_tr]:border-line"
      >
        <thead className="font-mono text-[11px] uppercase text-muted">
          <tr>
            {heads.map((head) => (
              <th key={head} scope="col" className="px-4 py-2.5 font-medium">
                {head || <span className="sr-only">Actions</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Bar({
  percent,
  fill,
  label,
}: {
  percent: number;
  fill: 'orange' | 'blue' | 'green' | 'grey';
  label?: string;
}) {
  const width = Math.max(0, Math.min(100, percent));
  return (
    <div
      {...(label
        ? {
            role: 'progressbar',
            'aria-valuenow': Math.round(width),
            'aria-valuemin': 0,
            'aria-valuemax': 100,
            'aria-label': label,
          }
        : { 'aria-hidden': true })}
      className="h-5 w-full overflow-hidden rounded-lg border border-[#3a3a3a] bg-[#282828]"
    >
      {width > 0 && (
        <div
          className={cn('-m-px h-5 rounded-lg', `admin-fill-${fill}`)}
          style={{ width: `max(12px, calc(${width}% + 2px))` }}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- states -- */

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-[10px] border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] leading-relaxed text-danger-soft"
    >
      {children}
    </p>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-[13px] leading-relaxed text-[#c4c4c4]">
      {children}
    </div>
  );
}

export function Empty({ title, description }: { title: string; description?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#3a3a3a] px-6 py-10 text-center">
      <p className="text-[15px]">{title}</p>
      {description && (
        <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted text-pretty">
          {description}
        </p>
      )}
    </div>
  );
}

/** Takes a query's error and its refetch, so a failed list never looks empty. */
export function LoadError({ error, onRetry }: { error: Error | null; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-danger/30 bg-danger/5 px-6 py-8 text-center"
    >
      <p className="text-[15px]">That did not load</p>
      <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted">
        {error?.message ?? 'Something went wrong while fetching this.'}
      </p>
      <Button size="sm" variant="secondary" className="mt-4" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

export function Loading({ rows = 3, className = 'h-24' }: { rows?: number; className?: string }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className={cn('w-full rounded-2xl', className)} />
      ))}
    </div>
  );
}
