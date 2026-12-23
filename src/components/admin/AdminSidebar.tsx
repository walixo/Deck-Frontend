import {
  ArrowUpRightIcon,
  ChevronUpDownIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Wordmark } from '@/components/layout/Wordmark';
import { Avatar } from '@/components/ui/Avatar';
import { gamesUrl, matchUrl, tvUrl, vaultUrl } from '@/lib/siblings';
import { cn } from '@/lib/utils';
import type { AdminInsights, AdminOverview, PublicUser } from '@/types';
import { NAV, waitingCount, type NavItem } from './nav';

interface SidebarProps {
  user: PublicUser;
  overview?: AdminOverview;
  insights?: AdminInsights;
  collapsed?: boolean;
  /** Collapses the sidebar, or closes the drawer on a phone. */
  onToggle: () => void;
  onSearch: () => void;
  drawer?: boolean;
}

/** The brand, search and every destination. The same column on a phone, in a drawer. */
export function AdminSidebar({
  user,
  overview,
  insights,
  collapsed = false,
  onToggle,
  onSearch,
  drawer = false,
}: SidebarProps) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className={cn(
          'flex shrink-0 items-center gap-2 px-3.5',
          collapsed ? 'flex-col py-3' : 'h-14 justify-between',
        )}
      >
        {!collapsed && <Switcher />}
        <button
          type="button"
          onClick={onToggle}
          aria-label={
            drawer ? 'Close the menu' : collapsed ? 'Expand the sidebar' : 'Collapse the sidebar'
          }
          aria-expanded={drawer ? undefined : !collapsed}
          className="flex size-8 items-center justify-center rounded-[9px] text-muted transition-colors hover:bg-surface-2 hover:text-body"
        >
          {drawer ? (
            <XMarkIcon aria-hidden="true" className="size-5" />
          ) : (
            <PanelIcon className="size-[18px]" />
          )}
        </button>
      </div>

      <nav
        aria-label="Admin sections"
        className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-2 pb-4"
      >
        <button
          type="button"
          onClick={onSearch}
          aria-label="Search"
          aria-keyshortcuts="/"
          title={collapsed ? 'Search' : undefined}
          className={cn(ROW, 'w-full text-[#b4b4b4] hover:bg-surface-2 hover:text-body')}
        >
          <MagnifyingGlassIcon aria-hidden="true" className="size-[18px] shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">Search</span>
              <kbd className="flex size-5 items-center justify-center rounded-md bg-surface-2 font-mono text-[11px] text-[#c4c4c4]">
                /
              </kbd>
            </>
          )}
        </button>

        {NAV.map((group, index) => (
          <div key={group.label ?? index} className={cn(group.label && 'mt-6')}>
            {group.label &&
              (collapsed ? (
                <div aria-hidden="true" className="mx-2 mb-2 border-t border-line" />
              ) : (
                <h2 className="mb-1.5 px-2.5 font-mono text-[11px] tracking-normal uppercase text-muted">
                  {group.label}
                </h2>
              ))}
            <ul className="space-y-px">
              {group.items.map((item) => (
                <li key={item.to}>
                  <Row
                    item={item}
                    collapsed={collapsed}
                    count={waitingCount(item, overview, insights)}
                    onPick={drawer ? onToggle : undefined}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Whose name the trail is about to record. */}
      <div
        className={cn(
          'flex shrink-0 items-center gap-2.5 border-t border-line p-3.5',
          collapsed && 'justify-center px-0',
        )}
        title={collapsed ? user.name : undefined}
      >
        <Avatar user={user} size="xs" />
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1 truncate text-[13px]">{user.name}</span>
            <span className="font-mono text-[11px] uppercase text-muted">Admin</span>
          </>
        )}
      </div>
    </div>
  );
}

const ROW =
  'relative flex h-[34px] items-center gap-2.5 rounded-[10px] px-2.5 text-[14px] tracking-[-0.01em] transition-colors duration-150';

function Row({
  item,
  collapsed,
  count,
  onPick,
}: {
  item: NavItem;
  collapsed: boolean;
  count: number;
  onPick?: () => void;
}) {
  return (
    <NavLink
      to={item.to}
      end={item.to === '/admin'}
      onClick={onPick}
      title={collapsed ? item.label : undefined}
      aria-label={count > 0 ? `${item.label}, ${count} waiting` : item.label}
      className={({ isActive }) =>
        cn(
          ROW,
          collapsed && 'justify-center px-0',
          isActive ? 'bg-surface-2 text-body' : 'text-[#b4b4b4] hover:bg-surface hover:text-body',
        )
      }
    >
      {item.tile ? (
        <span
          aria-hidden="true"
          className={cn(
            'flex size-[18px] shrink-0 items-center justify-center rounded-[5px] text-white',
            item.tile,
          )}
        >
          <item.icon className="size-3" strokeWidth={2} />
        </span>
      ) : (
        <item.icon aria-hidden="true" className="size-[18px] shrink-0" />
      )}
      {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
      {count > 0 &&
        (collapsed ? (
          <span
            aria-hidden="true"
            className="absolute right-2 top-1.5 size-1.5 rounded-full bg-pop"
          />
        ) : (
          <span className="font-mono text-[11px] uppercase text-muted tabular-nums">
            {item.tile ? `${count} waiting` : count}
          </span>
        ))}
    </NavLink>
  );
}

/** Deck's mark, and the way across to the sites this admin looks after. */
function Switcher() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const sites = [
    { label: 'Match', href: matchUrl() },
    { label: 'Deck Games', href: gamesUrl() },
    { label: 'Deck TV', href: tvUrl() },
    { label: 'Vault', href: vaultUrl() },
  ];
  const row =
    'flex h-9 items-center justify-between gap-3 rounded-[9px] px-2.5 text-[13px] text-[#c4c4c4] hover:bg-deep hover:text-body';

  return (
    <div
      ref={ref}
      className="relative"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return;
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        button.current?.focus();
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !ref.current?.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((now) => !now)}
        aria-expanded={open}
        aria-label="Deck admin: go to another Deck site"
        className="flex h-8 items-center gap-2 rounded-[9px] px-1.5 text-[14px] transition-colors hover:bg-surface-2"
      >
        <Wordmark className="h-3.5 w-auto" />
        <span className="text-muted">Admin</span>
        <ChevronUpDownIcon aria-hidden="true" className="size-4 text-muted" />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-20 mt-1.5 w-52 rounded-xl border border-[#3a3a3a] bg-surface-2 p-1.5 shadow-[0_16px_40px_rgb(0_0_0/0.5)]">
          <Link to="/" className={row}>
            Deck
          </Link>
          {sites.map((site) => (
            <a key={site.label} href={site.href} className={row}>
              {site.label}
              <ArrowUpRightIcon aria-hidden="true" className="size-3.5 text-muted" />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

/** A window with its left column marked. Heroicons has no such glyph. */
function PanelIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="3" y="3.75" width="18" height="16.5" rx="4" />
      <path d="M9.5 3.75v16.5M6 7.5h.5M6 10.5h.5" />
    </svg>
  );
}
