import { useState } from 'react';
import {
  Button,
  Empty,
  LoadError,
  Loading,
  Meta,
  PageCount,
  PageIntro,
  Rows,
  Tag,
  type Tone,
} from '@/components/admin/ui';
import { Select } from '@/components/ui/Field';
import { useAuditTrail } from '@/hooks/useAdmin';
import { AUDIT_ACTIONS, type AuditAction, type AuditEvent } from '@/types';

/**
 * How each action reads, and how loudly.
 *
 * Anything that moves money, hands over access or deletes is inverted. Routine
 * approvals are tinted and edits stay grey, so the serious entries are the ones your eye lands on when scanning
 * a page of them.
 */
const ACTION_STYLE: Record<AuditAction, { label: string; tone: Tone }> = {
  'role.granted': { label: 'Staff granted', tone: 'strong' },
  'role.revoked': { label: 'Staff revoked', tone: 'strong' },
  'payout.recorded': { label: 'Payout', tone: 'strong' },
  /* Approving a raise is the one approval that lets somebody collect money
     from strangers, so it is weighted with the access changes, not with the
     routine yes/no of a listing. */
  'fundraise.approved': { label: 'Fundraise approved', tone: 'strong' },
  'fundraise.rejected': { label: 'Fundraise rejected', tone: 'neutral' },
  'fundraise.changed': { label: 'Fundraise changed', tone: 'neutral' },
  'futuregen.added': { label: 'Future Gen added', tone: 'green' },
  'futuregen.removed': { label: 'Future Gen removed', tone: 'neutral' },
  'user.verified': { label: 'Verified', tone: 'green' },
  'user.unverified': { label: 'Verification removed', tone: 'neutral' },
  'merch.approved': { label: 'Approved', tone: 'green' },
  'merch.rejected': { label: 'Rejected', tone: 'neutral' },
  'merch.edited': { label: 'Listing edited', tone: 'neutral' },
  'merch.retired': { label: 'Listing retired', tone: 'neutral' },
  'game.approved': { label: 'Game approved', tone: 'green' },
  'game.rejected': { label: 'Game rejected', tone: 'neutral' },
  'match.paused': { label: 'Match paused', tone: 'neutral' },
  'match.unpaused': { label: 'Match unpaused', tone: 'neutral' },
  'match.reports.dismissed': { label: 'Match reports dismissed', tone: 'neutral' },
  'match.section.changed': { label: 'Match section changed', tone: 'neutral' },
  'match.section.declined': {
    label: 'Match section request declined',
    tone: 'neutral',
  },
  'match.ai.unblocked': { label: 'Match AI calls unblocked', tone: 'neutral' },
  'match.night.saved': { label: 'Match night saved', tone: 'neutral' },
  'match.night.removed': { label: 'Match night removed', tone: 'neutral' },
  'match.verification.approved': {
    label: 'Match verification approved',
    tone: 'neutral',
  },
  'match.verification.declined': {
    label: 'Match verification declined',
    tone: 'neutral',
  },
  'match.giftcards.issued': { label: 'Match gift cards issued', tone: 'neutral' },
  'match.giftcard.voided': { label: 'Match gift card cancelled', tone: 'neutral' },
  'site.settings.changed': { label: 'Site settings changed', tone: 'neutral' },
  'match.brandcards.synced': { label: 'Brand cards synced', tone: 'neutral' },
  'match.brandcard.product': { label: 'Brand card changed', tone: 'neutral' },
  'match.brandcard.retried': { label: 'Brand card retried', tone: 'neutral' },
  'match.brandcard.refunded': { label: 'Brand card refunded', tone: 'neutral' },
  'game.edited': { label: 'Game edited', tone: 'neutral' },
  'game.removed': { label: 'Game removed', tone: 'strong' },
  'ad.approved': { label: 'Ad approved', tone: 'green' },
  'ad.rejected': { label: 'Ad rejected', tone: 'neutral' },
  'ad.pulled': { label: 'Ad pulled', tone: 'strong' },
  'import.published': { label: 'Import published', tone: 'green' },
  'import.rejected': { label: 'Import rejected', tone: 'neutral' },
  'listing.resolved': { label: 'Request resolved', tone: 'green' },
  'listing.dismissed': { label: 'Request dismissed', tone: 'neutral' },
  'order.shipped': { label: 'Shipped', tone: 'blue' },
  'order.delivered': { label: 'Delivered', tone: 'blue' },
  'item.edited': { label: 'Launch edited', tone: 'neutral' },
  'item.deleted': { label: 'Launch deleted', tone: 'strong' },
  /* Moving a launch to another board day changes who it competes with, which
     is why it is staff-only and why it is here at all. */
  'item.rescheduled': { label: 'Launch rescheduled', tone: 'neutral' },
  'category.created': { label: 'Category added', tone: 'neutral' },
  'category.updated': { label: 'Category edited', tone: 'neutral' },
  'category.removed': { label: 'Category removed', tone: 'strong' },
  'post.created': { label: 'Post written', tone: 'neutral' },
  'post.published': { label: 'Post published', tone: 'green' },
  'post.unpublished': { label: 'Post pulled', tone: 'neutral' },
  'post.deleted': { label: 'Post deleted', tone: 'strong' },
  'comment.deleted': { label: 'Comment removed', tone: 'neutral' },
  'topic.edited': { label: 'Topic edited', tone: 'neutral' },
  'topic.deleted': { label: 'Topic deleted', tone: 'strong' },
  'topic.moderated': { label: 'Topic pinned/locked', tone: 'neutral' },
  'reply.deleted': { label: 'Reply removed', tone: 'neutral' },
  /* A completed sale is the entry Deck later invoices its commission against,
     so it is weighted with the money actions rather than the approvals. */
  'acquisition.sold': { label: 'Acquisition sold', tone: 'strong' },
  'acquisition.approved': { label: 'Listing approved', tone: 'green' },
  'acquisition.rejected': { label: 'Listing turned down', tone: 'neutral' },
  'acquisition.removed': { label: 'Listing removed', tone: 'strong' },
  /* Approving a custom print commits Deck to putting a stranger's image on an
     object and posting it, so it sits with the consequential approvals. */
  'custom.approved': { label: 'Print approved', tone: 'green' },
  'custom.rejected': { label: 'Print turned down', tone: 'neutral' },
};

/*
 * The lookup, made total.
 *
 * Reading the trail must never be able to fail. An audit log's whole job is to
 * still be readable on the day something has gone wrong, and an older build of
 * this page reaching a newer server is exactly that day — the previous version
 * indexed this table directly and blanked the entire admin route the first time
 * the server recorded an action it had not been taught. An entry Deck cannot
 * name is still evidence, so it renders with its raw action string rather than
 * taking the page down.
 */
function describe(action: string): { label: string; tone: Tone } {
  return (
    ACTION_STYLE[action as AuditAction] ?? {
      label: action.replace(/[._]/g, ' '),
      tone: 'neutral',
    }
  );
}

/*
 * The filter's options, banded by the noun in front of the dot.
 *
 * Derived from AUDIT_ACTIONS rather than listed again, so adding an action on
 * both sides is enough to make it filterable — there is no third place to
 * forget. An action whose prefix is not named below falls into "Other", which
 * means a new prefix shows up rather than silently having no option.
 */
const GROUP_NAMES: Record<string, string> = {
  role: 'Access',
  user: 'Access',
  item: 'Launches',
  category: 'Launches',
  comment: 'Launches',
  fundraise: 'Money',
  payout: 'Money',
  acquisition: 'Money',
  futuregen: 'Launches',
  order: 'Shop',
  merch: 'Shop',
  custom: 'Shop',
  post: 'Content',
  ad: 'Content',
  game: 'Products',
  match: 'Products',
  site: 'Access',
  import: 'Launches',
  listing: 'Launches',
  topic: 'Forum',
  reply: 'Forum',
};

const FILTER_GROUPS = (() => {
  const groups = new Map<string, AuditAction[]>();
  for (const value of AUDIT_ACTIONS) {
    const name = GROUP_NAMES[value.split('.')[0]] ?? 'Other';
    groups.set(name, [...(groups.get(name) ?? []), value]);
  }
  return [...groups].map(([label, actions]) => ({ label, actions }));
})();

const stamp = (value: string) =>
  new Date(value).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

/**
 * Who did what, and when.
 *
 * Read-only, because the trail is append-only — there is nothing to edit here
 * and no endpoint that would accept it. Names are shown as they were recorded
 * at the time rather than looked up now, so an entry still reads correctly
 * after someone changes their handle or leaves.
 */
export function AdminAudit() {
  const [action, setAction] = useState('');
  const { data: events, isLoading, error, refetch } = useAuditTrail(action, '');

  return (
    <div className="space-y-6">
      {events && (
        <PageCount>
          {events.meta.total} {events.meta.total === 1 ? 'entry' : 'entries'}
        </PageCount>
      )}
      <PageIntro>
        Every privileged action on Deck, newest first. Entries cannot be edited or removed — not
        from here, and not by any other part of the app.
      </PageIntro>

      {/* One grouped list rather than a chip per action: at over sixty actions
          the chips filled the screen before the first entry. */}
      <div className="sm:max-w-xs">
        <Select
          label="Show"
          value={action}
          onChange={(event) => setAction(event.target.value)}
          options={[{ value: '', label: 'Everything' }]}
          groups={FILTER_GROUPS.map((group) => ({
            label: group.label,
            options: group.actions.map((value) => ({ value, label: describe(value).label })),
          }))}
        />
      </div>

      {isLoading ? (
        <Loading rows={5} className="h-16" />
      ) : !events ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : events.data.length ? (
        <>
          <Rows>
            {events.data.map((event) => (
              <li key={event.id}>
                <Entry event={event} />
              </li>
            ))}
          </Rows>
          <p className="font-mono text-[12px] text-muted">
            Showing {events.data.length} of {events.meta.total}
          </p>
        </>
      ) : (
        <Empty
          title="Nothing recorded yet"
          description={
            action
              ? 'No entries of that kind. Try another filter.'
              : 'Privileged actions will appear here as they happen.'
          }
        />
      )}
    </div>
  );
}

function Entry({ event }: { event: AuditEvent }) {
  const [open, setOpen] = useState(false);
  const style = describe(event.action);
  const hasDetail = event.before !== undefined || event.after !== undefined;

  return (
    <article>
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2 p-3.5 sm:px-4">
        <div className="sm:w-44">
          <Tag tone={style.tone}>{style.label}</Tag>
        </div>
        <div className="min-w-0 flex-1 basis-60">
          <p className="break-words text-[14px] leading-snug text-pretty">{event.summary}</p>
          <Meta className="mt-1 break-all">
            {event.actorName}
            {event.actorEmail ? ` · ${event.actorEmail}` : ''} · {stamp(event.createdAt)}
            {event.ip ? ` · ${event.ip}` : ''}
          </Meta>
        </div>
        {hasDetail && (
          <Button size="sm" variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? 'Hide' : 'Detail'}
          </Button>
        )}
      </div>

      {/* The raw snapshot. Ugly on purpose — this is evidence, not a summary,
          and it should be obvious that nothing has been prettied up. */}
      {open && hasDetail && (
        <div className="space-y-3 border-t border-line p-4">
          <Meta>
            {event.targetType}: {event.targetLabel}
          </Meta>
          <div className="grid gap-3 lg:grid-cols-2">
            {event.before !== undefined && <Snapshot label="Before" value={event.before} />}
            {event.after !== undefined && <Snapshot label="After" value={event.after} />}
          </div>
        </div>
      )}
    </article>
  );
}

function Snapshot({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="min-w-0">
      <p className="text-[12px] text-muted">{label}</p>
      <pre
        tabIndex={0}
        className="mt-1 overflow-x-auto rounded-[10px] border border-line bg-canvas p-3 font-mono text-[12px]"
      >
        {JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}
