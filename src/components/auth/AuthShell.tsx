import type { ReactNode } from 'react';
import { GlassPanes } from '@/components/illustrations/GlassPanes';
import { Logo } from '@/components/layout/Logo';
import { Backdrop } from '@/components/ui/Ambient';

/*
 * Sign-in and sign-up, either side of one illustration.
 *
 * The words here have to hold whoever arrives: this page is served on Deck, on
 * the Games subdomain and from Vault, and it is reached as often by somebody
 * part-way through a game as by somebody who came to sign up. It used to pitch
 * the launch board, which was true when the board was the whole product and
 * has been wrong since it stopped being.
 */
interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="relative isolate overflow-hidden">
      <Backdrop pattern="halftone" />

      <div className="relative mx-auto grid min-h-[calc(100dvh-4rem)] max-w-5xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-16">
        {/* Form column */}
        <div className="mx-auto w-full max-w-md animate-[var(--animate-slide-up)] lg:order-2">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo className="h-7 w-auto" />
          </div>

          {/* `shadow-hard`, not `-xl`. The hard-shadow scale is 3 / 5 / 8 / 12px
              and the top of it is sized for something small and clickable — on
              a card this large a 12px offset stops reading as depth and starts
              reading as a second card behind the first. */}
          <div className="rounded-slab border border-line bg-surface p-6 shadow-hard sm:p-8">
            <h1 className="display-tight text-2xl text-balance">{title}</h1>
            <p className="mt-2.5 text-sm leading-relaxed text-muted text-pretty">{subtitle}</p>

            <div className="mt-7">{children}</div>
          </div>

          <p className="mt-6 text-center text-sm text-muted">{footer}</p>
        </div>

        {/* Illustration column — decorative, so it drops out entirely on small screens. */}
        <div
          className="hidden animate-[var(--animate-slide-up)] lg:order-1 lg:block"
          style={{ animationDelay: '120ms' }}
        >
          <GlassPanes className="max-w-lg" />
          <h2 className="display-tight mt-8 max-w-sm text-3xl text-balance">
            One account, all of Deck.
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted text-pretty">
            The same sign-in plays a game on Deck Games, takes a call on Match and holds your gift
            cards in Vault — and carries your keys and your payouts if you build on any of it.
          </p>
        </div>
      </div>
    </div>
  );
}
