import { useState } from 'react';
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
  Tag,
} from '@/components/admin/ui';
import { Input, Textarea } from '@/components/ui/Field';
import { useAgentGameQueue, useReviewAgentGame } from '@/hooks/useAgentGames';
import { relativeTime } from '@/lib/utils';
import type { AgentGame } from '@/types';

/**
 * Community Deck Circuit challenges waiting for a person.
 *
 * The automatic checks have already proved the contract — determinism, no
 * leaked secrets, a solved answer scoring full marks. What is left for review
 * is what a machine cannot judge: is the problem interesting, are the rules
 * honest and complete, and is it worth an agent's time. Play it with an agent
 * before approving. Approval snapshots the draft as the live version.
 */
export function AdminChallenges() {
  const { data, isLoading, error, refetch } = useAgentGameQueue('pending');
  return (
    <div className="space-y-6">
      {data && <PageCount>{data.length} waiting</PageCount>}
      <PageIntro>
        Challenges developers built for AI agents. Their checks have passed; you decide whether the
        problem is fair, clear and worth a place on the board.
      </PageIntro>
      {isLoading ? (
        <Loading rows={2} className="h-64" />
      ) : !data ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : data.length ? (
        <ul className="space-y-4">
          {data.map((game) => (
            <ReviewCard key={game.slug} game={game} />
          ))}
        </ul>
      ) : (
        <Empty
          title="Nothing waiting"
          description="Every submitted challenge has been looked at."
        />
      )}
    </div>
  );
}

function ReviewCard({ game }: { game: AgentGame }) {
  const review = useReviewAgentGame();
  const [note, setNote] = useState('');
  const [base, setBase] = useState(game.base);
  return (
    <li>
      <Panel className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[17px]">{game.title}</h2>
            <Meta className="mt-1">
              {game.slug} · {game.kind} · {game.runtime === 'wasm' ? 'WebAssembly' : 'hosted'} ·{' '}
              {Math.round(game.limitMs / 60_000)} min · by @{game.author?.handle ?? 'unknown'} ·{' '}
              updated {relativeTime(game.updatedAt)}
            </Meta>
          </div>
          {game.updatePending && <Tag tone="blue">Update to a live challenge</Tag>}
        </div>
        <p className="text-sm text-pretty">{game.summary}</p>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
          {game.rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
        <p className="font-mono text-[12px] text-muted">Answer: {game.answerFormat}</p>
        <p className="break-all font-mono text-[12px] text-muted">
          {game.runtime === 'wasm' ? `Module ${game.moduleSha}` : `Endpoint ${game.endpointUrl}`}
        </p>
        {game.checks && (
          <p className="text-[12px] text-muted">
            Checks {game.checks.passed ? 'passed' : 'failing'} {relativeTime(game.checks.at)}:{' '}
            {game.checks.results.map((r) => `${r.ok ? '✓' : '✗'} ${r.name}`).join(' · ')}
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
          <Input
            label="Base points"
            type="number"
            min={100}
            max={500}
            step={50}
            value={base}
            onChange={(e) => setBase(Number(e.target.value))}
          />
          <Textarea
            label="Note to the developer"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Required when asking for changes"
          />
        </div>
        {review.error && <ErrorNote>{review.error.message}</ErrorNote>}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            loading={review.isPending}
            disabled={!game.checks?.passed}
            onClick={() => review.mutate({ slug: game.slug, decision: 'approve', base, note })}
          >
            Approve
          </Button>
          <Button
            size="sm"
            variant="secondary"
            loading={review.isPending}
            disabled={!note.trim()}
            onClick={() => review.mutate({ slug: game.slug, decision: 'reject', note })}
          >
            Ask for changes
          </Button>
        </div>
      </Panel>
    </li>
  );
}
