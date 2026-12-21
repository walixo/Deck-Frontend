import { useState } from 'react';
import { cn } from '@/lib/utils';
import { CountryCard } from '../money';
import {
  AboutCard,
  EmailAlertsCard,
  HandlesEditor,
  InstallCard,
  PingCard,
  SectionCard,
} from '../parts';
import { SITES, linksFor } from '../util';
import { CARD, LABEL, LINK, QUIET } from '../styles';
import type { MatchHandles, MatchProfile, MatchSettingChange, Online } from '../matchApi';
import { DrawerHeader } from './DrawerHeader';

/**
 * Who you are here, and the handful of things you set once.
 *
 * Age, city and bio, socials, country, pings, email alerts, which side you are on, adding Match to the home
 * screen, and signing out. All of it was on the lobby, permanently, between the credit balance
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
  onSaveSetting: (change: MatchSettingChange) => Promise<boolean>;
  onSignOut: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const links = linksFor(profile);

  return (
    <div className="space-y-5">
      <DrawerHeader title="You" onBack={onBack} />

      <AboutCard profile={profile} onSave={onSaveSetting} />

      <section className={CARD}>
        <div className="flex items-center justify-between gap-3">
          <p className={LABEL}>Your handles</p>
          <button type="button" onClick={() => setEditing(!editing)} className={LINK}>
            {editing ? 'Close' : links.length || profile.handle ? 'Change' : 'Add'}
          </button>
        </div>
        {editing ? (
          <div className="mt-3">
            <HandlesEditor
              value={{ x: profile.x, instagram: profile.instagram, handle: profile.handle }}
              onSave={async (handles) => {
                const saved = await onSaveHandles(handles);
                if (saved) setEditing(false);
                return saved;
              }}
            />
          </div>
        ) : (
          <div className="mt-2 space-y-1">
            {profile.handle ? (
              <p className="font-mono text-[17px]">
                @{profile.handle}{' '}
                <span className="text-[12px] uppercase tracking-[0.12em] text-[#ff8fab]">
                  on Match
                </span>
              </p>
            ) : (
              <p className="text-[14px] text-white/45">
                No Match handle yet — add one so people you swap with can call you back.
              </p>
            )}
            {links.map((link) => (
              <p key={link.site} className="font-mono text-[17px]">
                @{link.handle}{' '}
                <span className="text-[12px] uppercase tracking-[0.12em] text-white/45">
                  on {SITES[link.site].name}
                </span>
              </p>
            ))}
            {!links.length && !profile.handle && (
              <p className="text-[15px] text-white/40">Not added — you’ll need one to share</p>
            )}
          </div>
        )}
      </section>

      <PingCard online={online} profile={profile} onToggle={onTogglePings} />
      <EmailAlertsCard profile={profile} onSave={onSaveSetting} />
      <CountryCard
        key={profile.country}
        country={profile.country}
        onSave={(country) => onSaveSetting({ country })}
      />
      <SectionCard profile={profile} onRequest={onRequestSection} />
      <InstallCard />

      <button type="button" onClick={onSignOut} className={cn(QUIET, 'w-full')}>
        Sign out
      </button>
    </div>
  );
}
