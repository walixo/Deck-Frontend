import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { naira } from '../credit';
import { dayName, timeName } from '../dateWords';
import {
  matchApi,
  type MatchDate,
  type MatchInvite,
  type MatchProfile,
  type MatchWallet,
} from '../matchApi';
import { TileArt, type TileScene } from './TileArt';

/**
 * The ways out of the lobby, as pictures: the wallet across the top, then you,
 * your dates, your usage and inviting a friend. Each tile's artwork runs to
 * its edges and melts into the caption, and each says one true thing about you
 * rather than describing the screen behind it.
 */

const TILE =
  'group relative isolate block w-full overflow-hidden rounded-[26px] bg-[#1a151c] text-left outline-none transition-transform duration-300 ease-out hover:-translate-y-0.5 active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-[#ff8fab]';
/** A hairline inside the edge, over the artwork, so tiles hold their shape on black. */
const EDGE =
  'pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(255_255_255_/_0.08),inset_0_1px_0_rgb(255_255_255_/_0.10)]';
const ART = 'transition-transform duration-700 ease-out group-hover:scale-[1.04]';

export function LobbyTiles({
  profile,
  wallet,
  plus,
  dates,
  invite,
  onWallet,
  onYou,
  onDates,
}: {
  profile: MatchProfile;
  wallet: MatchWallet | null;
  plus: boolean;
  dates: MatchDate[];
  invite: MatchInvite | null;
  /** Opens the wallet, at one of its cards if asked. */
  onWallet: (at?: 'usage' | 'invite') => void;
  onYou: () => void;
  onDates: () => void;
}) {
  const spent = useSpentThisMonth(Boolean(wallet));
  const set = dates.find((date) => date.status === 'set' && date.plan);
  const waiting = dates.find((date) => date.status === 'planning');

  return (
    <nav aria-label="More in Match" className="grid grid-cols-2 gap-2.5 sm:gap-3">
      {wallet && (
        <button
          type="button"
          onClick={() => onWallet()}
          className={cn(TILE, 'col-span-2 aspect-[1.9] max-h-[300px]')}
        >
          <TileArt
            scene="ribbon"
            className={cn(ART, 'absolute inset-y-0 right-0 h-full w-[56%] origin-right')}
          />
          <span className="relative flex h-full w-[62%] flex-col justify-between p-[clamp(1.1rem,5vw,1.75rem)]">
            <span className="block">
              <span className="block text-[clamp(1rem,4.6vw,1.375rem)] font-medium tracking-[-0.02em]">
                Wallet
              </span>
              <span className="mt-0.5 block text-[clamp(1.5rem,7.4vw,2.25rem)] font-semibold leading-[1.1] tracking-[-0.04em] tabular-nums">
                {naira(wallet.creditMinor)}
                <span className="text-[0.62em] font-medium tracking-[-0.02em] text-white/45">
                  {' '}
                  credit
                </span>
              </span>
            </span>
            <span className="block space-y-1.5 text-[clamp(0.75rem,3.3vw,0.875rem)] text-white/65">
              <Fact>{plus ? 'Match+ is on' : `Match+ for ${naira(wallet.prices.plus)}`}</Fact>
              <Fact>
                {wallet.verified
                  ? 'Verified'
                  : wallet.prices.badge
                    ? `Verified badge, ${naira(wallet.prices.badge)}`
                    : 'Free Verified badge'}
              </Fact>
            </span>
          </span>
          <span className={EDGE} />
        </button>
      )}

      <SmallTile
        scene="satin-rose"
        title="Your dates"
        onOpen={onDates}
        note={
          set?.plan
            ? `${dayName(set.plan.day)} at ${timeName(set.plan.time)}`
            : waiting
              ? 'One to plan'
              : 'Start with a call'
        }
      />
      <SmallTile
        scene="drop"
        title="You"
        onOpen={onYou}
        note={
          profile.handle ? `@${profile.handle}` : profile.city ? profile.city : 'Choose your handle'
        }
      />
      {wallet && (
        <SmallTile
          scene="satin-mint"
          title="Usage"
          wide={!invite}
          onOpen={() => onWallet('usage')}
          note={spent === null ? 'Where credit goes' : `${naira(spent)} this month`}
        />
      )}
      {wallet && invite && (
        <SmallTile
          scene="coins"
          title="Invite a friend"
          onOpen={() => onWallet('invite')}
          note={
            invite.bonusMinor > 0 ? `${naira(invite.bonusMinor)} for you both` : 'Share your link'
          }
        />
      )}
    </nav>
  );
}

function SmallTile({
  scene,
  title,
  note,
  wide = false,
  onOpen,
}: {
  scene: TileScene;
  title: string;
  note: string;
  /** Across both columns, when it would otherwise sit alone on its row. */
  wide?: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(TILE, wide ? 'col-span-2 aspect-[2.2]' : 'aspect-[1.12]', 'max-h-[260px]')}
    >
      <span className="absolute inset-x-0 top-0 h-[80%] overflow-hidden [mask-image:linear-gradient(#000_56%,rgb(0_0_0_/_0.5)_78%,transparent)]">
        <TileArt scene={scene} className={cn(ART, 'h-full w-full')} />
        {/* Focus falls off towards the caption, as it would through a lens. */}
        <span className="absolute inset-x-0 bottom-0 h-[58%] backdrop-blur-[3px] [mask-image:linear-gradient(transparent,#000_45%)]" />
        <span className="absolute inset-x-0 bottom-0 h-[38%] backdrop-blur-[12px] [mask-image:linear-gradient(transparent,#000_55%)]" />
      </span>
      <span className="absolute inset-x-0 bottom-0 block px-3 pb-[clamp(0.8rem,3.8vw,1.25rem)] text-center">
        <span className="block text-[clamp(0.875rem,3.9vw,1.0625rem)] font-medium tracking-[-0.015em]">
          {title}
        </span>
        <span className="mt-0.5 block truncate text-[clamp(0.75rem,3.3vw,0.875rem)] text-white/60 tabular-nums">
          {note}
        </span>
      </span>
      <span className={EDGE} />
    </button>
  );
}

/** A short line with a scalloped tick. */
function Fact({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[1.25em] shrink-0">
        <path
          fill="rgb(255 255 255 / 0.32)"
          d="M12 1.6l2.6 2 3.2-.5 1.3 3 3 1.3-.5 3.2 2 2.6-2 2.6.5 3.2-3 1.3-1.3 3-3.2-.5-2.6 2-2.6-2-3.2.5-1.3-3-3-1.3.5-3.2-2-2.6 2-2.6-.5-3.2 3-1.3 1.3-3 3.2.5z"
          transform="translate(12 12) scale(.92) translate(-12 -13.2)"
        />
        <path
          d="M8.3 12.2l2.6 2.5 4.9-5"
          fill="none"
          stroke="#1a151c"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="truncate">{children}</span>
    </span>
  );
}

/** Credit spent so far this month, or null until it is known. */
function useSpentThisMonth(on: boolean): number | null {
  const [spent, setSpent] = useState<number | null>(null);
  useEffect(() => {
    if (!on) return;
    let live = true;
    matchApi
      .spending('month')
      .then((usage) => live && setSpent(usage.spentMinor))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [on]);
  return spent;
}
