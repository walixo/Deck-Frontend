import { useState } from 'react';
import {
  Button,
  Empty,
  ErrorNote,
  Facts,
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
import { VerifiedMark } from '@/components/ui/VerifiedMark';
import { useCustomQueue, useReviewDesign } from '@/hooks/useCustom';
import { cn, formatMoney, relativeTime } from '@/lib/utils';
import { PLACEMENT_LABELS, type CustomDesign } from '@/types';

/**
 * The print desk.
 *
 * Every design here ends as a physical object in the post with Deck's return
 * address on it, which makes this the review with the longest tail: a bad
 * approval is not a page somebody can unpublish. So the artwork is shown large
 * on a checkerboard — transparency is the single most common thing wrong with
 * an upload and it is invisible against any solid background.
 */
export function AdminCustom() {
  const { data, isLoading, error, refetch } = useCustomQueue();

  return (
    <div className="space-y-8">
      {data && <PageCount>{data.submitted.length} waiting</PageCount>}
      <PageIntro>
        Artwork people have sent in to be printed. Approving one clears it to be ordered — check it
        is theirs to print, and that it is not something Deck would rather not post.
      </PageIntro>

      {isLoading ? (
        <Loading rows={2} className="h-64" />
      ) : !data ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          <Section title="Waiting on a decision" count={data.submitted.length}>
            {data.submitted.length ? (
              <ul className="space-y-4">
                {data.submitted.map((design) => (
                  <ReviewCard key={design.id} design={design} />
                ))}
              </ul>
            ) : (
              <Empty title="Nothing waiting" description="No new artwork has been sent in." />
            )}
          </Section>
          {data.approved.length > 0 && <Ledger title="Approved" designs={data.approved} />}
          {data.rejected.length > 0 && <Ledger title="Turned down" designs={data.rejected} />}
        </>
      )}
    </div>
  );
}

function Ledger({ title, designs }: { title: string; designs: CustomDesign[] }) {
  return (
    <Section title={title} count={designs.length}>
      <Rows>
        {designs.map((design) => (
          <li key={design.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-3.5 sm:px-4">
            <Artwork url={design.artworkUrl} className="size-10" />
            <span className="min-w-0 flex-1 basis-32 truncate text-[14px]">{design.name}</span>
            <Meta>
              {design.reference} · {design.product}
            </Meta>
            <span className="font-mono text-[13px] tabular-nums">
              {formatMoney(design.priceMinor, design.currency)}
            </span>
          </li>
        ))}
      </Rows>
    </Section>
  );
}

/**
 * The artwork on a checkerboard.
 *
 * Transparency is the thing most often wrong with an upload, and a PNG with a
 * white background looks identical to a transparent one on a white card. The
 * board makes the difference obvious at a glance, which is the whole reason
 * design tools use one.
 */
function Artwork({ url, className }: { url: string; className?: string }) {
  return (
    <span
      className={cn(
        'block shrink-0 overflow-hidden rounded-lg border border-line bg-white',
        className,
      )}
      style={{
        backgroundImage:
          'linear-gradient(45deg,#d8d8d8 25%,transparent 25%),linear-gradient(-45deg,#d8d8d8 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#d8d8d8 75%),linear-gradient(-45deg,transparent 75%,#d8d8d8 75%)',
        backgroundSize: '12px 12px',
        backgroundPosition: '0 0,0 6px,6px -6px,-6px 0',
      }}
    >
      <img src={url} alt="" className="size-full object-contain" />
    </span>
  );
}

function ReviewCard({ design }: { design: CustomDesign }) {
  const review = useReviewDesign();
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const decide = async (approve: boolean) => {
    setError(null);
    if (note.trim().length < 4) {
      setError('Say why — the person who uploaded it sees this.');
      return;
    }

    try {
      await review.mutateAsync({ reference: design.reference, approve, note: note.trim() });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'That did not go through');
    }
  };

  return (
    <li>
      <Panel className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap gap-5">
          <Artwork url={design.artworkUrl} className="size-40" />

          <div className="min-w-0 flex-1 basis-64">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h3 className="text-[17px]">{design.name}</h3>
              <p className="font-mono text-[17px] tabular-nums">
                {formatMoney(design.priceMinor, design.currency)}
              </p>
            </div>
            <Meta className="mt-1.5 mb-4">
              {design.owner && <Avatar user={design.owner} size="xs" />}
              <span>{design.owner?.name}</span>
              {design.owner?.verified && <VerifiedMark name={design.owner.name} />}
              <span>
                · {design.reference} · {relativeTime(design.createdAt)}
              </span>
            </Meta>
            <Facts
              facts={[
                { label: 'Product', value: design.product },
                { label: 'Colour', value: design.garment },
                {
                  label: 'Placement',
                  value: PLACEMENT_LABELS[design.placement] ?? design.placement,
                },
                { label: 'Size', value: design.size ?? '—' },
                { label: 'Artwork', value: `${design.analysis.width}×${design.analysis.height}` },
                { label: 'Prints to', value: `${design.analysis.maxInchesAtGoodDpi}"` },
                {
                  label: 'Background',
                  value: design.analysis.transparent ? 'Transparent' : 'Solid',
                },
                { label: 'Coverage', value: `${Math.round(design.analysis.inkCoverage * 100)}%` },
              ]}
            />
          </div>
        </div>

        {design.analysis.warnings.length > 0 && (
          <ul className="space-y-2">
            {design.analysis.warnings.map((warning) => (
              <li key={warning} className="flex items-start gap-2.5 text-[13px] leading-relaxed">
                <Tag tone="orange">Check</Tag>
                <span className="text-pretty">{warning}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="space-y-3 border-t border-line pt-4">
          <Textarea
            label="Note to them"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={300}
            placeholder="Clean file, good to print"
            hint="Needed either way."
          />
          {error && <ErrorNote>{error}</ErrorNote>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" loading={review.isPending} onClick={() => void decide(true)}>
              Approve for print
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
