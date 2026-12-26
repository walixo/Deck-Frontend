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
  PageIntro,
  Panel,
  Rows,
  Section,
  Tag,
} from '@/components/admin/ui';
import { Avatar } from '@/components/ui/Avatar';
import { Textarea } from '@/components/ui/Field';
import { useGameQueue, useReviewGame } from '@/hooks/useGames';
import { formatNumber, relativeTime } from '@/lib/utils';
import { GAME_GENRE_LABELS, GAME_ORIENTATION_LABELS, type GameSummary } from '@/types';

/**
 * The arcade's review queue.
 *
 * Approving a game puts somebody else's page one click from Deck's, under
 * Deck's recommendation — so the questions are the same ones as for a listing:
 * is it theirs, does the link go where it says, and is it something Deck wants
 * to send people to.
 *
 * Framing is a separate switch from approving, and defaults off. A game can be
 * worth listing without being trusted to run inside Deck's chrome, where its
 * JavaScript could imitate Deck's own UI — and unlike the listing, that trust
 * cannot be withdrawn after the fact by the maker changing their page.
 */
export function AdminGames() {
  const { data, isLoading, error, refetch } = useGameQueue();

  const pending = data?.filter((game) => game.status === 'pending') ?? [];
  const decided = data?.filter((game) => game.status !== 'pending') ?? [];

  return (
    <div className="space-y-8">
      {data && <PageCount>{pending.length} waiting</PageCount>}
      <PageIntro>
        Games people have submitted to the arcade. Deck links out to them rather than framing them,
        so the risk is what you are recommending, not what you are running.
      </PageIntro>

      {isLoading ? (
        <Loading className="h-48" />
      ) : !data ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          <Section title="Waiting on a decision" count={pending.length}>
            {pending.length ? (
              <ul className="space-y-4">
                {pending.map((game) => (
                  <ReviewCard key={game.id} game={game} />
                ))}
              </ul>
            ) : (
              <Empty title="Nothing waiting" description="Every submission has been looked at." />
            )}
          </Section>

          <Section title="Already decided" count={decided.length}>
            {decided.length ? (
              <Rows>
                {decided.map((game) => (
                  <DecidedRow key={game.id} game={game} />
                ))}
              </Rows>
            ) : (
              <Empty title="Nothing yet" />
            )}
          </Section>
        </>
      )}
    </div>
  );
}

function ReviewCard({ game }: { game: GameSummary }) {
  const review = useReviewGame();
  const [note, setNote] = useState('');
  /* SDK games are built to run in Deck's player, so framing starts on for
     them; anything else still has to be cleared deliberately. */
  const [embeddable, setEmbeddable] = useState(game.sdk);
  const [featured, setFeatured] = useState(false);

  return (
    <li>
      <Panel className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-2xl">
            <h3 className="text-[17px]">{game.title}</h3>
            <p className="mt-1 text-sm text-muted text-pretty">{game.tagline}</p>
            <Meta className="mt-2">
              {GAME_GENRE_LABELS[game.genre]} · {GAME_ORIENTATION_LABELS[game.orientation]}
              {game.sdk && ' · Deck Games SDK'} · submitted {relativeTime(game.createdAt)}
            </Meta>
          </div>
          {game.author && (
            <div className="flex items-center gap-2 text-[13px]">
              <Avatar user={game.author} size="sm" />
              <div>
                <p>{game.author.name}</p>
                <p className="font-mono text-[12px] text-muted">@{game.author.username}</p>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
          <Link
            to={`/games/${game.slug}?mode=test`}
            className="underline underline-offset-4 hover:text-accent"
          >
            Try it in the player →
          </Link>
          {game.playUrl && (
            <a
              href={game.playUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all font-mono text-[12px] leading-5 text-muted underline underline-offset-4 hover:text-accent"
            >
              {game.playUrl} ↗
            </a>
          )}
        </div>

        {game.coverUrl && (
          <img
            src={game.coverUrl}
            alt=""
            className="max-h-48 w-auto rounded-xl border border-line"
          />
        )}

        <div className="space-y-4 border-t border-line pt-4">
          <Textarea
            label="Note (required to reject)"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={600}
            hint="Sent to the maker. Editing their submission puts it back in this queue."
          />

          <div className="flex flex-wrap gap-4">
            <Toggle checked={featured} onChange={setFeatured} label="Feature on the shelf" />
            <Toggle
              checked={embeddable}
              onChange={setEmbeddable}
              label="Allow framing inside Deck"
            />
          </div>

          {review.error && <ErrorNote>{review.error.message}</ErrorNote>}
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              loading={review.isPending}
              onClick={() =>
                review.mutate({
                  id: game.id,
                  status: 'approved',
                  reviewNote: note.trim() || undefined,
                  embeddable,
                  featured,
                })
              }
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={!note.trim()}
              loading={review.isPending}
              onClick={() =>
                review.mutate({ id: game.id, status: 'rejected', reviewNote: note.trim() })
              }
            >
              Reject
            </Button>
          </div>
        </div>
      </Panel>
    </li>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[13px]">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 shrink-0"
      />
      {label}
    </label>
  );
}

function DecidedRow({ game }: { game: GameSummary }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="truncate text-[14px]">{game.title}</p>
        <Meta className="mt-0.5">
          {GAME_GENRE_LABELS[game.genre]} · {formatNumber(game.plays)} plays
          {game.embeddable && ' · framed'}
          {game.featured && ' · featured'}
        </Meta>
      </div>
      <Tag tone={game.status === 'approved' ? 'green' : 'neutral'}>{game.status}</Tag>
    </li>
  );
}
