import { useState } from 'react';
import { CategoryIcon, ICON_SET, type IconKey } from '@/components/illustrations/CategoryIcon';
import { useAsk } from '@/components/admin/context';
import {
  Button,
  Empty,
  ErrorNote,
  LoadError,
  Loading,
  PageCount,
  PageIntro,
  Panel,
  Rows,
  Section,
  Tag,
} from '@/components/admin/ui';
import { Input, Textarea } from '@/components/ui/Field';
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from '@/hooks/useCategories';
import { RequestError } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { CategoryCount } from '@/types';

const ICON_KEYS = Object.keys(ICON_SET) as IconKey[];

/**
 * Staff management for launch categories.
 *
 * Categories decide the shape of the whole board — the browse strip, the submit
 * form's picker, every filter URL — which is why this is staff-only rather than
 * something a maker can add mid-launch.
 *
 * Two rules are enforced by the server and surfaced here so the UI never offers
 * an action that will be refused:
 *
 *  - **Slugs are immutable.** They are the key every launch stores and every
 *    shared filter link carries. Editing one would orphan launches and break
 *    URLs, so the field is shown read-only and retiring is offered instead.
 *  - **Delete only while empty.** Anything holding launches can be retired —
 *    closed to new launches, still readable on the old ones — but not removed.
 */
export function AdminCategories() {
  const { data: categories, isLoading, error, refetch } = useCategories();

  return (
    <div className="space-y-8">
      {categories && <PageCount>{categories.length} categories</PageCount>}
      <PageIntro>
        What kinds of thing can launch on Deck. Adding one makes it available in the submit form
        immediately — no deploy. Retiring one closes it to new launches without touching the
        launches already filed there.
      </PageIntro>

      <CategoryForm />

      <Section title="All categories" count={categories?.length}>
        {isLoading ? (
          <Loading rows={4} className="h-16" />
        ) : !categories ? (
          <LoadError error={error} onRetry={() => void refetch()} />
        ) : categories.length ? (
          <Rows>
            {categories.map((category) => (
              <CategoryRow key={category.id} category={category} />
            ))}
          </Rows>
        ) : (
          <Empty title="No categories yet" description="Add the first one above." />
        )}
      </Section>
    </div>
  );
}

/* --------------------------------------------------------------- creating --- */

function CategoryForm() {
  const create = useCreateCategory();

  const [label, setLabel] = useState('');
  const [icon, setIcon] = useState<IconKey>('sparkles');
  const [blurb, setBlurb] = useState('');
  const [order, setOrder] = useState('100');

  const error = create.error instanceof RequestError ? create.error : null;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    create.mutate(
      {
        label: label.trim(),
        icon,
        blurb: blurb.trim() || undefined,
        order: Number(order) || 100,
      },
      {
        onSuccess: () => {
          setLabel('');
          setBlurb('');
          setOrder('100');
        },
      },
    );
  };

  return (
    <Panel className="p-4 sm:p-5">
      <h2 className="text-[15px]">Add a category</h2>

      <form onSubmit={submit} className="mt-4 space-y-5" noValidate>
        {error && !error.fields.length && <ErrorNote>{error.message}</ErrorNote>}

        <div className="grid gap-5 sm:grid-cols-[1fr_7rem]">
          <Input
            label="Name"
            required
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            error={error?.fieldError('label')}
            maxLength={40}
            hint="Shown on the browse strip and every launch chip. The slug is derived from it."
            placeholder="Security & Privacy"
          />
          <Input
            label="Order"
            type="number"
            inputMode="numeric"
            value={order}
            onChange={(event) => setOrder(event.target.value)}
            error={error?.fieldError('order')}
            hint="Ascending."
          />
        </div>

        <Textarea
          label="Blurb (optional)"
          rows={2}
          value={blurb}
          onChange={(event) => setBlurb(event.target.value)}
          error={error?.fieldError('blurb')}
          maxLength={160}
          hint="One line, shown on the category page."
        />

        <IconPicker value={icon} onChange={setIcon} error={error?.fieldError('icon')} />

        <Button type="submit" loading={create.isPending} disabled={label.trim().length < 2}>
          Add category
        </Button>
      </form>
    </Panel>
  );
}

/**
 * The curated set, as a grid of real icons.
 *
 * A dropdown of thirty names would be useless — nobody knows what
 * `wrench-screwdriver` looks like without seeing it. Rendered as a radiogroup so
 * arrow keys work and the selection is announced.
 */
function IconPicker({
  value,
  onChange,
  error,
}: {
  value: IconKey;
  onChange: (key: IconKey) => void;
  error?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-medium">Icon</legend>
      <div
        role="radiogroup"
        aria-label="Category icon"
        className="grid grid-cols-[repeat(auto-fill,2.75rem)] gap-1.5"
      >
        {ICON_KEYS.map((key) => {
          const selected = key === value;
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={key.replace(/-/g, ' ')}
              title={key.replace(/-/g, ' ')}
              onClick={() => onChange(key)}
              className={cn(
                'flex aspect-square items-center justify-center rounded-[10px] border transition-colors',
                selected
                  ? 'border-accent/70 bg-accent/10 text-accent'
                  : 'border-line text-muted hover:bg-surface-2 hover:text-body',
              )}
            >
              {/* Rendered from the same map the category strip uses, so what you
                  pick here is exactly what appears on the site. */}
              <IconPreview iconKey={key} />
            </button>
          );
        })}
      </div>
      {error && (
        <div className="mt-2">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
    </fieldset>
  );
}

function IconPreview({ iconKey }: { iconKey: IconKey }) {
  const Icon = ICON_SET[iconKey];
  return <Icon className="size-5" aria-hidden="true" />;
}

/* ---------------------------------------------------------------- editing --- */

function CategoryRow({ category }: { category: CategoryCount }) {
  const update = useUpdateCategory();
  const remove = useDeleteCategory();
  const ask = useAsk();

  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(category.label);
  const [icon, setIcon] = useState<IconKey>(category.icon as IconKey);

  const error =
    update.error instanceof RequestError
      ? update.error
      : remove.error instanceof RequestError
        ? remove.error
        : null;

  const save = () => {
    update.mutate(
      { id: category.id, label: label.trim(), icon },
      { onSuccess: () => setEditing(false) },
    );
  };

  return (
    <li className="space-y-3 p-3.5 sm:px-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-surface-2">
          <CategoryIcon category={category.slug} className="size-5 text-body" aria-hidden />
        </span>

        <span className="min-w-0 flex-1 basis-40">
          <span className="flex items-center gap-2 text-[14px]">
            {category.label}
            {!category.active && <Tag>Retired</Tag>}
          </span>
          <span className="mt-0.5 block font-mono text-[12px] sm:truncate text-muted">
            /{category.slug} · {category.count} {category.count === 1 ? 'launch' : 'launches'} ·
            order {category.order}
          </span>
        </span>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setEditing((open) => !open)}>
            {editing ? 'Cancel' : 'Edit'}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            loading={update.isPending}
            onClick={() => update.mutate({ id: category.id, active: !category.active })}
          >
            {category.active ? 'Retire' : 'Reopen'}
          </Button>

          {/* Offered only when it would succeed. The server refuses a delete on
              anything holding launches, and a button that always errors is worse
              than no button. */}
          {category.count === 0 && (
            <Button
              variant="danger"
              size="sm"
              loading={remove.isPending}
              onClick={async () => {
                const sure = await ask.confirm({
                  title: `Delete ${category.label}?`,
                  body: 'It holds no launches. This cannot be undone.',
                  action: 'Delete category',
                  danger: true,
                });
                if (sure) remove.mutate(category.id);
              }}
            >
              Delete
            </Button>
          )}
        </div>
      </div>

      {error && <ErrorNote>{error.message}</ErrorNote>}

      {editing && (
        <div className="space-y-4 border-t border-line pt-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Name"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              maxLength={40}
            />
            <Input
              label="Slug"
              value={category.slug}
              readOnly
              hint="Fixed — every launch and every filter link uses it. Retire and re-add to change it."
            />
          </div>

          <IconPicker value={icon} onChange={setIcon} />

          <Button size="sm" loading={update.isPending} onClick={save}>
            Save changes
          </Button>
        </div>
      )}
    </li>
  );
}
