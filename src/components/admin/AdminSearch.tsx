import { MagnifyingGlassIcon, UsersIcon } from '@heroicons/react/24/outline';
import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { ALL_ITEMS } from './nav';

/**
 * Jump to a section, or look somebody up.
 *
 * Opened from the sidebar or with `/`. It searches what is really searchable:
 * the section names here, and people through the same search the People page
 * uses — anything else would be a box that finds nothing.
 */
export function AdminSearch({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const navigate = useNavigate();
  const id = useId();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const term = query.trim();
  const results = [
    ...ALL_ITEMS.filter((item) => item.label.toLowerCase().includes(term.toLowerCase())).map(
      (item) => ({ to: item.to, label: item.label, icon: item.icon, tag: 'Section' }),
    ),
    ...(term
      ? [
          {
            to: `/admin/users?q=${encodeURIComponent(term)}`,
            label: `Find “${term}” in People`,
            icon: UsersIcon,
            tag: 'People',
          },
        ]
      : []),
  ];

  const go = (index: number) => {
    const result = results[index];
    if (!result) return;
    onClose();
    void navigate(result.to);
  };

  const move = (next: number) => {
    const index = Math.max(0, Math.min(results.length - 1, next));
    setActive(index);
    listRef.current?.children[index]?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <dialog
      ref={ref}
      aria-label="Search the admin"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === ref.current && onClose()}
      className="mx-auto mt-[12vh] w-[min(34rem,calc(100vw-2rem))] animate-[admin-pop_0.2s_ease-out] overflow-hidden rounded-2xl border border-line bg-surface p-0"
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <MagnifyingGlassIcon aria-hidden="true" className="size-4 shrink-0 text-muted" />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-activedescendant={results.length ? `${id}-${active}` : undefined}
          aria-label="Search sections and people"
          placeholder="Search sections and people"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') move(active + 1);
            else if (event.key === 'ArrowUp') move(active - 1);
            else if (event.key === 'Enter') go(active);
            else return;
            event.preventDefault();
          }}
          className="h-13 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
        />
        <kbd className="rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted">
          esc
        </kbd>
      </div>
      <ul
        ref={listRef}
        id={`${id}-list`}
        role="listbox"
        aria-label="Results"
        className="max-h-[50vh] overflow-y-auto p-2"
      >
        {results.map((result, index) => (
          <li
            key={result.to}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === active}
            onPointerMove={() => setActive(index)}
            onClick={() => go(index)}
            className={cn(
              'flex h-10 cursor-pointer items-center gap-3 rounded-[10px] px-3 text-[14px]',
              index === active ? 'bg-surface-2 text-body' : 'text-[#b8b8b8]',
            )}
          >
            <result.icon aria-hidden="true" className="size-4 shrink-0" />
            <span className="min-w-0 flex-1 truncate">{result.label}</span>
            <span className="font-mono text-[11px] uppercase text-muted">{result.tag}</span>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
