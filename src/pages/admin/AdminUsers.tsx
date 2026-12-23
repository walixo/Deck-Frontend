import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAsk } from '@/components/admin/context';
import {
  Button,
  Empty,
  ErrorNote,
  LoadError,
  Loading,
  PageCount,
  Rows,
  Tabs,
  Tag,
} from '@/components/admin/ui';
import { Avatar } from '@/components/ui/Avatar';
import { VerifiedMark } from '@/components/ui/VerifiedMark';
import { useAdminUsers, useSetVerified, useUpdateRole } from '@/hooks/useAdmin';
import { useAuth } from '@/hooks/useAuth';
import type { AdminUser } from '@/types';
import { profilePath } from '@/lib/utils';

const ROLES = [
  { value: '', label: 'Everyone' },
  { value: 'admin', label: 'Staff' },
  { value: 'user', label: 'Members' },
];

/**
 * People, and who among them is staff.
 *
 * The search box is submitted rather than filtered per keystroke — a role list
 * is not a thing you want re-querying on every letter. The term lives in the
 * URL, which is how the sidebar's search hands one over.
 */
export function AdminUsers() {
  const [params, setParams] = useSearchParams();
  const search = params.get('q') ?? '';
  const [role, setRole] = useState('');
  const { data: users, isLoading, error, refetch } = useAdminUsers(search, role);

  return (
    <div className="space-y-4">
      {users && (
        <PageCount>
          {users.meta.total} {users.meta.total === 1 ? 'person' : 'people'}
        </PageCount>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs label="People to show" value={role} options={ROLES} onChange={setRole} />
        <form
          /* A term arriving from elsewhere has to replace what was typed. */
          key={search}
          onSubmit={(event) => {
            event.preventDefault();
            const field = new FormData(event.currentTarget).get('q');
            const term = typeof field === 'string' ? field.trim() : '';
            setParams(term ? { q: term } : {});
          }}
          className="flex w-full gap-2 sm:w-96"
          role="search"
        >
          <input
            name="q"
            type="search"
            defaultValue={search}
            placeholder="Name, handle or email"
            aria-label="Search people"
            className="h-10 min-w-0 flex-1 rounded-[10px] border border-[var(--glass-edge)] bg-[var(--glass-fill)] px-3 text-[14px] outline-none placeholder:text-muted focus:border-accent/70 focus:ring-4 focus:ring-accent/15"
          />
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>
      </div>

      {isLoading ? (
        <Loading rows={5} className="h-16" />
      ) : !users ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : users.data.length ? (
        <>
          <Rows>
            {users.data.map((person) => (
              <li key={person.id}>
                <PersonRow person={person} />
              </li>
            ))}
          </Rows>
          <p className="font-mono text-[12px] text-muted">
            Showing {users.data.length} of {users.meta.total}
          </p>
        </>
      ) : (
        <Empty title="Nobody matches that" description="Try a different name or handle." />
      )}
    </div>
  );
}

function PersonRow({ person }: { person: AdminUser }) {
  const { user } = useAuth();
  const update = useUpdateRole();
  const verify = useSetVerified();
  const ask = useAsk();
  const [error, setError] = useState<string | null>(null);

  const isAdmin = person.role === 'admin';
  const isSelf = user?.id === person.id;

  const toggle = async () => {
    setError(null);
    try {
      await update.mutateAsync({ id: person.id, role: isAdmin ? 'user' : 'admin' });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'That did not go through');
    }
  };

  /*
   * A reason is required in both directions, and the server enforces it too.
   * The mark is a public claim Deck makes on somebody's behalf, so "why" has to
   * outlive whoever clicked — especially for removals, which people notice.
   */
  const toggleVerified = async () => {
    setError(null);
    const reason = await ask.reason({
      title: person.verified ? `Unverify @${person.username}?` : `Verify @${person.username}?`,
      label: person.verified
        ? 'Why is verification being removed?'
        : 'What is their verification based on?',
      hint: 'Kept in the trail. At least four characters.',
      action: person.verified ? 'Remove verification' : 'Verify',
      danger: person.verified,
      minLength: 4,
      maxLength: 200,
    });
    if (!reason) return;

    try {
      await verify.mutateAsync({
        id: person.id,
        verified: !person.verified,
        reason,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'That did not go through');
    }
  };

  return (
    <div className="space-y-3 p-3.5 sm:px-4">
      <div className="flex flex-wrap items-center gap-3">
        <Avatar user={person} size="sm" />
        <div className="min-w-0 flex-1 basis-40">
          <p className="flex flex-wrap items-center gap-2 text-[14px]">
            <Link to={profilePath(person.username)} className="underline-offset-4 hover:underline">
              {person.name}
            </Link>
            {person.verified && <VerifiedMark name={person.name} />}
            {isAdmin && <Tag tone="orange">Staff</Tag>}
            {isSelf && <Tag>You</Tag>}
          </p>
          <p className="truncate font-mono text-[12px] text-muted">{person.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Verification is about identity, staff is about privileges — an
              admin can hold either, both or neither, so they are separate
              controls rather than one combined state. */}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => void toggleVerified()}
            loading={verify.isPending}
          >
            {person.verified ? 'Unverify' : 'Verify'}
          </Button>
          {/*
            Self-demotion is refused by the server too. Hiding the button as
            well means the guard never has to fire for an honest misclick — the
            API check is the one that matters, this is just not offering the rake.
          */}
          {!isSelf && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void toggle()}
              loading={update.isPending}
            >
              {isAdmin ? 'Remove staff' : 'Make staff'}
            </Button>
          )}
        </div>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );
}
