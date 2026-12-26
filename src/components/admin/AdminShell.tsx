import { Bars3Icon } from '@heroicons/react/24/outline';
import { useQueryClient } from '@tanstack/react-query';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { SectionSkeleton } from '@/components/ui/Skeleton';
import { adminKeys, useAdminInsights, useAdminOverview } from '@/hooks/useAdmin';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import type { PublicUser } from '@/types';
import { AdminSearch } from './AdminSearch';
import { AdminSidebar } from './AdminSidebar';
import { AskProvider } from './AskProvider';
import { CountSlot } from './context';
import { ALL_ITEMS } from './nav';

const STORAGE_KEY = 'deck-admin-sidebar';

/**
 * The staff area: one gate, one nav, one place every admin function lives.
 *
 * Guarding here rather than in each page means a new admin route is protected
 * by existing under this element — nobody has to remember to add a check. It
 * waits for the session to resolve before deciding: redirecting on a merely
 * unloaded session would bounce an admin off their own dashboard on refresh.
 *
 * It stands outside the site's own layout. This is a tool with its own frame,
 * and the shop's menu and footer around it were two navigations too many.
 */
export function AdminShell() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="admin-ui dark flex min-h-dvh items-center justify-center bg-canvas">
        <span
          role="status"
          aria-label="Checking your session"
          className="size-6 animate-spin rounded-full border border-muted border-t-transparent"
        />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  /* Signed in but not staff. Home rather than a "forbidden" page: there is
     nothing here for them, and saying so in detail only advertises the area. */
  if (user?.role !== 'admin') return <Navigate to="/" replace />;

  return <Frame user={user} />;
}

function Frame({ user }: { user: PublicUser }) {
  const { pathname } = useLocation();
  const { data: overview } = useAdminOverview();
  const { data: insights } = useAdminInsights();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [searching, setSearching] = useState(false);
  const [menu, setMenu] = useState(false);
  const scroller = useRef<HTMLElement>(null);

  /* Read once during initial state rather than in an effect — the collapsed
     sidebar should be collapsed on first paint, not flick open then shut. */
  const [collapsed, setCollapsed] = useState(
    () => globalThis.localStorage?.getItem(STORAGE_KEY) === 'collapsed',
  );

  useEffect(() => {
    globalThis.localStorage?.setItem(STORAGE_KEY, collapsed ? 'collapsed' : 'expanded');
  }, [collapsed]);

  /* The page scrolls inside the panel, so the window's own reset misses it. */
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      /* A slash typed into a field, or behind an open dialog, is just a slash. */
      const target = event.target as HTMLElement;
      if (target.closest('input, textarea, select, [contenteditable]')) return;
      if (document.querySelector('dialog[open]')) return;
      event.preventDefault();
      setSearching(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  /* Any decision, on any page, can empty a queue. Watching for them here keeps
     the sidebar's counts right without each hook having to know about them. */
  const client = useQueryClient();
  useEffect(
    () =>
      client.getMutationCache().subscribe((event) => {
        if (event.type !== 'updated' || event.action.type !== 'success') return;
        void client.invalidateQueries({ queryKey: adminKeys.overview() });
        void client.invalidateQueries({ queryKey: adminKeys.insights() });
      }),
    [client],
  );

  const path = pathname.replace(/\/+$/, '');
  const title = ALL_ITEMS.find((item) => item.to === path)?.label ?? 'Admin';
  const shared = { user, overview, insights };

  return (
    <div className="admin-ui dark h-dvh overflow-hidden bg-[var(--admin-surround)] font-sans antialiased md:pl-5 md:pt-5">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-[10px] focus:bg-edge focus:px-4 focus:py-2 focus:text-sm focus:text-canvas"
      >
        Skip to content
      </a>

      <AskProvider>
        <div className="flex h-full overflow-hidden bg-canvas md:rounded-tl-[18px]">
          <aside
            className={cn(
              'hidden shrink-0 border-r border-line md:block',
              collapsed ? 'w-[60px]' : 'w-66',
            )}
          >
            <AdminSidebar
              {...shared}
              collapsed={collapsed}
              onToggle={() => setCollapsed((now) => !now)}
              onSearch={() => setSearching(true)}
            />
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-4 md:px-6">
              <button
                type="button"
                onClick={() => setMenu(true)}
                aria-label="Open the menu"
                className="-ml-1.5 flex size-10 items-center justify-center rounded-[10px] text-[#b4b4b4] hover:bg-surface-2 md:hidden"
              >
                <Bars3Icon aria-hidden="true" className="size-5" />
              </button>
              <h1 className="truncate text-[15px] tracking-[-0.02em]">{title}</h1>
              <span
                ref={setSlot}
                className="truncate font-mono text-[12px] uppercase text-muted tabular-nums"
              />
            </header>

            <main
              id="admin-main"
              ref={scroller}
              tabIndex={-1}
              className="min-h-0 flex-1 overflow-y-auto outline-none"
            >
              <div className="mx-auto max-w-[1200px] px-4 py-6 md:px-6">
                <CountSlot value={slot}>
                  {/* Each section is its own chunk. A boundary here keeps the
                      sidebar on screen while a section loads. */}
                  <Suspense fallback={<SectionSkeleton />}>
                    <Outlet />
                  </Suspense>
                </CountSlot>
              </div>
            </main>
          </div>
        </div>

        {menu && (
          <Drawer onClose={() => setMenu(false)}>
            <AdminSidebar
              {...shared}
              drawer
              onToggle={() => setMenu(false)}
              onSearch={() => {
                setMenu(false);
                setSearching(true);
              }}
            />
          </Drawer>
        )}
        {searching && <AdminSearch onClose={() => setSearching(false)} />}
      </AskProvider>
    </div>
  );
}

/** The sidebar on a phone: a modal, so focus stays in it and Escape shuts it. */
function Drawer({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label="Admin menu"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === ref.current && onClose()}
      className="m-0 h-dvh max-h-none w-[min(18rem,85vw)] animate-[admin-drawer_0.22s_ease-out] border-r border-line bg-canvas p-0"
    >
      {children}
    </dialog>
  );
}
