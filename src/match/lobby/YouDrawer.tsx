import { useState } from 'react';
import { cn } from '@/lib/utils';
import { CountryCard } from '../money';
import { HandlesEditor, InstallCard, PingCard, SectionCard } from '../parts';
import { SITES, linksFor } from '../util';
import { CARD, LABEL, LINK } from '../styles';
import type { MatchHandles, MatchProfile, Online } from '../matchApi';
import { DrawerHeader } from './DrawerHeader';

/**
 * Who you are here, and the handful of things you set once.
 *
 * Socials, country, pings, which side you are on, adding Match to the home
 * screen. All of it was on the lobby, permanently, between the credit balance
 * and the gift cards — five cards that most people touch once and never again,
 * sharing a visual register with "Find someone".
 */
export function YouDrawer({
  profile,
  online,
  onBack,
  onSaveHandles,
  onTogglePings,
  onRequestSection,
  onSaveSetting,
  onSignOut,
}: {
  profile: MatchProfile;
  online: Online | null;
  onBack: () => void;
  onSaveHandles: (handles: MatchHandles) => Promise<boolean>;
  onTogglePings: () => void;
  onRequestSection: (note: string) => Promise<boolean>;
  onSaveSetting: (change: { country?: string }) => Promise<boolean>;
  onSignOut: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const links = linksFor(profile);

  return (
    <div className="space-y-5">
      <DrawerHeader title="You" onBack={onBack} />

      <section className={CARD}>
        <div className="flex items-center justify-between gap-3">
          <p className={LABEL}>Your X and Instagram</p>
          <button type="button" onClick={() => setEditing(!editing)} className={LINK}>
            {editing ? 'Close' : links.length ? 'Change' : 'Add'}
          </button>
        </div>
        {editing ? (
          <div className="mt-3">
            <HandlesEditor
              value={{ x: profile.x, instagram: profile.instagram }}
              onSave={async (handles) => {
                const saved = await onSaveHandles(handles);
                if (saved) setEditing(false);
                return saved;
              }}
            />
          </div>
        ) : (
          <div className="mt-2 space-y-1">
            {links.map((link) => (
              <p key={link.site} className="font-mono text-[17px]">
                @{link.handle}{' '}
                <span className="text-[12px] uppercase tracking-[0.12em] text-white/45">
                  on {SITES[link.site].name}
                </span>
              </p>
            ))}
            {!links.length && (
              <p className="text-[15px] text-white/40">Not added — you’ll need one to share</p>
            )}
          </div>
        )}
      </section>

      <PingCard online={online} profile={profile} onToggle={onTogglePings} />
      <CountryCard
        key={profile.country}
        country={profile.country}
        onSave={(country) => onSaveSetting({ country })}
      />
      <SectionCard profile={profile} onRequest={onRequestSection} />
      <InstallCard />

      <p className="pt-1 text-center">
        <button
          type="button"
          onClick={onSignOut}
          className={cn(
            'text-[13px] text-white/45 underline underline-offset-4 transition-colors',
            'hover:text-white/70',
          )}
        >
          Sign out
        </button>
      </p>
    </div>
  );
}
