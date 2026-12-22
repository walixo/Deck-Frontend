import { useState } from 'react';
import { cn } from '@/lib/utils';
import { SlideToCall } from '../controls';
import { dayHeading } from '../dateWords';
import type { MatchGift, MatchMatch, MatchWallet } from '../matchApi';
import { GiftBar, VerifiedMark } from '../money';
import { LABEL } from '../styles';
import { SITES, giftPending, linksFor } from '../util';
import { ZoneOrb } from './zones/ZoneOrb';

/**
 * The people you swapped with. Each is a bar with their orb, and where and
 * when you met; it opens in place to call them, find them elsewhere or send
 * something. The latest is open to begin with.
 */

/** This many show before "Show all". */
const SHORT = 4;

const nameOf = (match: MatchMatch) =>
  match.handles.handle || match.handles.x || match.handles.instagram;

/** A steady colour for someone, from the name they gave you: nothing to do with zones. */
const toneOf = (name: string) =>
  [...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 360, 7);

/** "Yesterday · 4 min call · Music": when, how long, and the zone, as far as known. */
function story(match: MatchMatch): string {
  const { name, date } = dayHeading(match.at);
  const minutes = Math.round((match.talkedSeconds ?? 0) / 60);
  return [
    name === 'Today' || name === 'Yesterday' ? name : date,
    minutes > 0 && `${minutes} min call`,
    match.zone,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function MatchList({
  matches,
  wallet,
  pending,
  canCall,
  ringing,
  opensAt,
  onCall,
  onGift,
}: {
  matches: MatchMatch[];
  wallet: MatchWallet | null;
  pending: string | null;
  canCall: boolean;
  ringing: boolean;
  /** When calls next open, in words: "8pm". */
  opensAt: string;
  onCall: (match: MatchMatch) => void;
  onGift: (callId: string, gift: MatchGift) => void;
}) {
  /* Undefined until something is tapped, so the latest match stays the open one. */
  const [chosen, setChosen] = useState<string | null>();
  const [all, setAll] = useState(false);
  const open = chosen === undefined ? matches[0]?.callId : chosen;
  const shown = all ? matches : matches.slice(0, SHORT);

  return (
    <section>
      <div className="flex items-baseline justify-between px-1">
        <h2 className={LABEL}>Your matches</h2>
        <span className="text-[13px] text-white/45 tabular-nums">
          {matches.length} {matches.length === 1 ? 'person' : 'people'}
        </span>
      </div>
      <ul className="mt-3 space-y-2">
        {shown.map((match) => (
          <Person
            key={match.callId}
            match={match}
            open={open === match.callId}
            wallet={wallet}
            pending={pending}
            canCall={canCall}
            ringing={ringing}
            opensAt={opensAt}
            onToggle={() => setChosen(open === match.callId ? null : match.callId)}
            onCall={() => onCall(match)}
            onGift={(gift) => onGift(match.callId, gift)}
          />
        ))}
      </ul>
      {matches.length > SHORT && (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll(!all)}
          className="mt-3 h-12 w-full rounded-[16px] bg-white/[0.05] text-[14px] font-medium text-white/70 transition-colors hover:bg-white/[0.1] hover:text-white"
        >
          {all ? 'Show fewer' : `Show all ${matches.length}`}
        </button>
      )}
    </section>
  );
}

function Person({
  match,
  open,
  wallet,
  pending,
  canCall,
  ringing,
  opensAt,
  onToggle,
  onCall,
  onGift,
}: {
  match: MatchMatch;
  open: boolean;
  wallet: MatchWallet | null;
  pending: string | null;
  canCall: boolean;
  ringing: boolean;
  opensAt: string;
  onToggle: () => void;
  onCall: () => void;
  onGift: (gift: MatchGift) => void;
}) {
  const name = nameOf(match);
  const links = linksFor(match.handles);
  return (
    <li
      className={cn(
        'rounded-[22px] transition-colors duration-300',
        open ? 'bg-white/[0.09]' : 'bg-white/[0.05] hover:bg-white/[0.08]',
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full items-center gap-3.5 rounded-[22px] p-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#ff8fab]"
      >
        <span className="relative shrink-0">
          <ZoneOrb tone={toneOf(name)} className="size-12" />
          <span
            aria-hidden="true"
            className="absolute inset-0 grid place-items-center text-[19px] font-semibold uppercase text-white [text-shadow:0_1px_4px_rgb(0_0_0_/_0.45)]"
          >
            {name.replace(/^[^a-z0-9]+/i, '')[0]}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-[17px] font-medium tracking-[-0.02em]">@{name}</span>
            {match.verified && <VerifiedMark className="shrink-0" />}
          </span>
          <span className="mt-0.5 block truncate text-[13px] text-white/55">{story(match)}</span>
        </span>
        {/* A plus that lies down into a minus. */}
        <span
          aria-hidden="true"
          className="relative grid size-9 shrink-0 place-items-center rounded-[11px] bg-white/[0.09]"
        >
          <span className="absolute h-0.5 w-3.5 rounded-full bg-white/80" />
          <span
            className={cn(
              'absolute h-0.5 w-3.5 rounded-full bg-white/80 transition-transform duration-300 ease-[cubic-bezier(0.3,1.2,0.4,1)] motion-reduce:transition-none',
              !open && 'rotate-90',
            )}
          />
        </span>
      </button>
      <div
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        {/* Out of reach while closed, but there to shrink away. */}
        <div className="min-h-0 overflow-hidden" inert={!open}>
          <div className="space-y-2 px-3.5 pb-3.5 pt-0.5">
            {match.handles.handle && (
              <SlideToCall
                name={`@${match.handles.handle}`}
                disabled={!canCall || ringing}
                note={ringing ? 'A call is ringing' : `Calls open ${opensAt}`}
                onCall={onCall}
              />
            )}
            {links.map((link) => (
              <a
                key={link.site}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 items-center gap-3 rounded-[16px] bg-white/[0.07] px-4 text-[14px] outline-none transition-colors hover:bg-white/[0.13] focus-visible:ring-2 focus-visible:ring-[#ff8fab]"
              >
                <span className="shrink-0 text-white/55">{SITES[link.site].name}</span>
                <span className="min-w-0 flex-1 truncate text-right font-medium">
                  @{link.handle}
                </span>
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-4 shrink-0 text-white/55"
                >
                  <path d="M7 17L17 7M9 7h8v8" />
                </svg>
              </a>
            ))}
            {wallet && (
              <GiftBar
                prices={wallet.prices.gift}
                gifts={match.gifts}
                pending={giftPending(pending, match.callId)}
                onSend={onGift}
              />
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
