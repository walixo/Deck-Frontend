import { Suspense } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { SectionSkeleton } from '@/components/ui/Skeleton';
import { DECK_ORIGIN } from '@/lib/host';
import { cn } from '@/lib/utils';

/**
 * The chrome on tv.onedeck.africa.
 *
 * Its own shell, like Vault's: a channel has two places — what is on, and what
 * is coming — and nothing from the launch board's menus belongs above it. It
 * keeps Deck's design system, theme and session.
 */

const LINKS = [
  { to: '/', label: 'Watch', end: true },
  { to: '/guide', label: 'Guide' },
];

export function TvMark({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-2', className)}>
      <span className="font-display text-lg tracking-tight">Deck</span>
      <span className="rounded-md bg-pop px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-[0.08em] text-on-pop">
        TV
      </span>
    </span>
  );
}

export function TvLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-body">
      <a
        href="#tv-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-deep focus:px-4 focus:py-2 focus:text-sm focus:text-on-deep"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="Deck TV — home">
            <TvMark />
          </Link>

          <nav aria-label="Deck TV" className="ml-2 flex items-center gap-1">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] transition-colors',
                    isActive ? 'bg-deep text-on-deep' : 'text-muted hover:text-body',
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="tv-main" className="flex-1">
        <Suspense fallback={<SectionSkeleton />}>
          <Outlet />
        </Suspense>
      </main>

      <footer className="mt-20 border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 sm:px-6 lg:px-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
            Deck TV — all times Lagos
          </p>
          <a
            href={DECK_ORIGIN}
            className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted hover:text-body"
          >
            onedeck.africa
          </a>
        </div>
      </footer>
    </div>
  );
}
