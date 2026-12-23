import { useEffect, useState, type ReactNode } from 'react';
import { useInView } from '@/components/deckgames/motion';
import { cn } from '@/lib/utils';
import { naira } from '../credit';
import { dayName, timeName } from '../dateWords';
import {
  matchApi,
  type MatchCompanion,
  type MatchCompanions,
  type MatchDate,
  type MatchInvite,
  type MatchProfile,
  type MatchWallet,
  type MatchZones,
} from '../matchApi';
import { ZoneOrb } from './zones/ZoneOrb';

/**
 * The ways out of the lobby, in two groups with your matches between them.
 * `QuickTiles`: your dates, you, your usage and inviting a friend. `LobbyTiles`:
 * the wallet as a white card, your zones, and the AI companions. A frosted tile
 * turns white and lifts while you are on it. They come into focus one after
 * another the first time they are seen, and each says one true thing about you
 * rather than describing the screen behind it.
 */

const INK = 'text-[#201e23]';
const FOCUS =
  'outline-none focus-visible:ring-2 focus-visible:ring-[#ff8fab] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0a09]';

/** A frosted tile that turns white while someone is on it. */
const GLASS = cn(
  'group w-full rounded-[22px] bg-white/[0.11] text-left shadow-[inset_0_0_0_1px_rgb(255_255_255_/_0.05)] backdrop-blur-xl transition-[background-color,color,transform,box-shadow] duration-300 ease-out',
  'hover:bg-white hover:text-[#201e23] hover:shadow-[0_18px_40px_rgb(0_0_0_/_0.45)]',
  'focus-visible:bg-white focus-visible:text-[#201e23]',
  'active:scale-[0.98] active:bg-white active:text-[#201e23] active:duration-100',
  FOCUS,
);

/** Your dates, you, your usage and inviting a friend: above the people you met. */
export function QuickTiles({
  profile,
  wallet,
  dates,
  invite,
  spentMinor,
  onWallet,
  onYou,
  onDates,
}: {
  profile: Pick<MatchProfile, 'handle' | 'city'>;
  wallet: MatchWallet | null;
  dates: MatchDate[];
  invite: MatchInvite | null;
  /** This month's spending, where it is already known; fetched otherwise. */
  spentMinor?: number;
  /** Opens the wallet at one of its cards. */
  onWallet: (at: 'usage' | 'invite') => void;
  onYou: () => void;
  onDates: () => void;
}) {
  const fetched = useSpentThisMonth(Boolean(wallet) && spentMinor === undefined);
  const spent = spentMinor ?? fetched;
  const [nav, seen] = useInView<HTMLElement>();
  const set = dates.find((date) => date.status === 'set' && date.plan);
  const waiting = dates.find((date) => date.status === 'planning');

  return (
    <nav ref={nav} aria-label="Dates, you, usage and invites">
      <div className="grid grid-cols-2 gap-2.5 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none sm:gap-3">
        <Arrive seen={seen} order={0}>
          <SmallTile
            icon={<PairIcon />}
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
        </Arrive>
        <Arrive seen={seen} order={1}>
          <SmallTile
            icon={<PersonIcon />}
            title="You"
            onOpen={onYou}
            note={profile.handle ? `@${profile.handle}` : profile.city || 'Choose your handle'}
          />
        </Arrive>
        {wallet && (
          /* Across both columns on a phone, when it would sit alone on its row. */
          <Arrive seen={seen} order={2} className={invite ? undefined : 'max-sm:col-span-2'}>
            <SmallTile
              icon={<BarsIcon />}
              title="Usage"
              onOpen={() => onWallet('usage')}
              note={spent === null ? 'Where credit goes' : `${naira(spent)} this month`}
            />
          </Arrive>
        )}
        {wallet && invite && (
          <Arrive seen={seen} order={3}>
            <SmallTile
              icon={<PlusIcon />}
              title="Invite a friend"
              onOpen={() => onWallet('invite')}
              note={
                invite.bonusMinor > 0
                  ? `${naira(invite.bonusMinor)} for you both`
                  : 'Share your link'
              }
            />
          </Arrive>
        )}
      </div>
    </nav>
  );
}

export function LobbyTiles({
  profile,
  wallet,
  plus,
  zones,
  companions,
  onCompanion,
  onZones,
  onWallet,
}: {
  profile: Pick<MatchProfile, 'billing'>;
  wallet: MatchWallet | null;
  plus: boolean;
  zones: MatchZones | null;
  /** The AI companions; null until loaded or where they are off. */
  companions: MatchCompanions | null;
  onCompanion: (companion: MatchCompanion) => void;
  onZones: () => void;
  onWallet: () => void;
}) {
  const [nav, seen] = useInView<HTMLElement>();

  return (
    <nav ref={nav} aria-label="Wallet, zones and AI" className="space-y-2.5 sm:space-y-3">
      {wallet && (
        <Arrive seen={seen} order={0}>
          <WalletTile wallet={wallet} billing={profile.billing} plus={plus} onOpen={onWallet} />
        </Arrive>
      )}

      {zones && (
        <Arrive seen={seen} order={1}>
          <ZonesTile zones={zones} onOpen={onZones} />
        </Arrive>
      )}

      {companions?.companions.map((companion) => (
        <Arrive key={companion.id} seen={seen} order={2}>
          <button
            type="button"
            onClick={() => onCompanion(companion)}
            className={cn(GLASS, 'flex items-center gap-4 p-4')}
          >
            <span className="size-12 shrink-0 rounded-full bg-[radial-gradient(circle_at_32%_28%,#ffe3c4,#ff9c40_38%,#ff5c8a_70%,#7a4dff)] shadow-[0_0_22px_rgb(255_156_64_/_0.35)]" />
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-medium leading-tight tracking-[-0.02em]">
                Talk to {companion.name}, our AI
              </span>
              <span className="mt-1 block text-[13px] leading-tight opacity-65 tabular-nums">
                Any time of day, {naira(companions.secondMinor)} a second
              </span>
            </span>
          </button>
        </Arrive>
      ))}
    </nav>
  );
}

/** Brings a tile into focus from a blur, each a beat after the one before. */
function Arrive({
  seen,
  order,
  className,
  children,
}: {
  seen: boolean;
  order: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'transition-[opacity,filter,transform] duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
        !seen &&
          'translate-y-3 scale-[0.95] opacity-0 blur-[10px] motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:opacity-100 motion-reduce:blur-none',
        className,
      )}
      style={{ transitionDelay: `${order * 70}ms` }}
    >
      {children}
    </div>
  );
}

/** How many dots the wallet has: one a minute, or one a day of Match+. */
const DOTS = 14;
const DAY_MS = 86_400_000;

function WalletTile({
  wallet,
  billing,
  plus,
  onOpen,
}: {
  wallet: MatchWallet;
  billing: MatchProfile['billing'];
  plus: boolean;
  onOpen: () => void;
}) {
  /* Members talk on for free, so what runs down for them is their days. */
  const [now] = useState(() => Date.now());
  const days = wallet.plusUntil
    ? Math.max(0, Math.ceil((Date.parse(wallet.plusUntil) - now) / DAY_MS))
    : null;
  const minute = billing === 'second' ? wallet.prices.second * 60 : wallet.prices.minute;
  const minutes = minute > 0 ? Math.floor(wallet.creditMinor / minute) : 0;
  const left = days ?? minutes;
  const low = left <= 2;

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        'group block w-full rounded-[26px] bg-white p-[clamp(1.15rem,5vw,1.625rem)] text-left transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:shadow-[0_22px_50px_rgb(0_0_0_/_0.45)] active:translate-y-0 active:scale-[0.985]',
        INK,
        FOCUS,
      )}
    >
      <span className="flex items-center justify-between">
        <span className="text-[15px] font-medium tracking-[-0.015em]">Wallet</span>
        <span className="grid size-9 place-items-center rounded-full bg-[#f3f1ee] transition-colors duration-300 group-hover:bg-[#201e23] group-hover:text-white">
          <Icon className="size-4">
            <path d="M7 17L17 7M9 7h8v8" />
          </Icon>
        </span>
      </span>
      <span className="mt-3 flex flex-wrap items-baseline gap-x-2.5">
        <span className="text-[clamp(2.25rem,10.5vw,3rem)] font-medium leading-none tracking-[-0.05em] tabular-nums">
          {naira(wallet.creditMinor)}
        </span>
        <span className="text-[14px] text-[#201e23]/60">credit</span>
      </span>
      <span aria-hidden="true" className="mt-6 flex gap-[clamp(3px,1.4vw,7px)]">
        {Array.from({ length: DOTS }, (_, index) => (
          <span
            key={index}
            className={cn(
              'aspect-square w-full max-w-[18px] rounded-full',
              index >= left
                ? 'shadow-[inset_0_0_0_1.5px_rgb(32_30_35_/_0.16)]'
                : low
                  ? 'bg-[#ff8a50]'
                  : 'bg-[#201e23]',
            )}
          />
        ))}
      </span>
      <span className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-[#201e23]/60 tabular-nums">
        <span className={low ? 'text-[#b3501c]' : undefined}>
          {days !== null
            ? `${days} ${days === 1 ? 'day' : 'days'} of Match+ left`
            : `${minutes.toLocaleString()} extra ${minutes === 1 ? 'minute' : 'minutes'}`}
        </span>
        {days === null && (
          <span>{plus ? 'Match+ is on' : `Match+ for ${naira(wallet.prices.plus)}`}</span>
        )}
        <span>
          {wallet.verified
            ? 'Verified'
            : wallet.prices.badge
              ? `Verified badge, ${naira(wallet.prices.badge)}`
              : 'Free Verified badge'}
        </span>
      </span>
    </button>
  );
}

/** Your zones, across the row: which ones, and what is new in them. */
function ZonesTile({ zones, onOpen }: { zones: MatchZones; onOpen: () => void }) {
  const joined = zones.zones.filter((zone) => zone.joined);
  const unread = joined.reduce((sum, zone) => sum + zone.unread, 0);
  return (
    <button type="button" onClick={onOpen} className={cn(GLASS, 'flex items-center gap-4 p-4')}>
      <span className="flex shrink-0 -space-x-3">
        {(joined.length ? joined : zones.zones).slice(0, 3).map((zone) => (
          <ZoneOrb
            key={zone.slug}
            tone={zones.zones.indexOf(zone) * 36}
            className="size-10 ring-[3px] ring-[#201d20] transition-shadow duration-300 group-hover:ring-white group-active:ring-white"
          />
        ))}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-medium leading-tight tracking-[-0.02em]">
          Zones
        </span>
        <span className="mt-1 block truncate text-[13px] leading-tight opacity-65">
          {joined.length ? joined.map((zone) => zone.name).join(', ') : 'Find your kind of people'}
        </span>
      </span>
      {unread > 0 && (
        <span className="shrink-0 rounded-full bg-[#b197fc] px-2.5 py-1 text-[13px] font-medium text-[#1b1330] tabular-nums">
          {unread} new
        </span>
      )}
    </button>
  );
}

function SmallTile({
  icon,
  title,
  note,
  onOpen,
}: {
  icon: ReactNode;
  title: string;
  note: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        GLASS,
        'flex h-[8.5rem] flex-col justify-between p-4 hover:scale-[1.025] sm:h-[9.5rem]',
      )}
    >
      {icon}
      <span className="block w-full min-w-0">
        <span className="block text-[16px] font-medium leading-tight tracking-[-0.02em]">
          {title}
        </span>
        <span className="mt-1 block truncate text-[13px] leading-tight opacity-65 tabular-nums">
          {note}
        </span>
      </span>
    </button>
  );
}

/* ----------------------------------------------------------------- icons --- */

function Icon({
  className = 'size-[22px]',
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('shrink-0', className)}
    >
      {children}
    </svg>
  );
}

/** Two people overlapping: solid circles with the shared part cut out. */
const PairIcon = () => (
  <Icon>
    <path
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
      d="M8 5.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM16 5.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z"
    />
  </Icon>
);
const PersonIcon = () => (
  <Icon>
    <circle cx="12" cy="8" r="3.8" />
    <path d="M4.8 20c.7-3.7 3.6-5.6 7.2-5.6s6.5 1.9 7.2 5.6" />
  </Icon>
);
const BarsIcon = () => (
  <Icon>
    <path d="M5 19v-6M12 19V5M19 19v-9" />
  </Icon>
);
const PlusIcon = () => (
  <Icon>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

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
