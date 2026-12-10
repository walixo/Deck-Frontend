import { useState } from 'react';
import { cn } from '@/lib/utils';
import { isIOS, isInstalled, pushSupported, useInstallPrompt } from './device';
import { CARD, FIELD, LOVE, QUIET } from './styles';
import type { MatchHandles, MatchProfile, Online } from './matchApi';
import { SITES, other, plural, type Site } from './util';

/**
 * The pieces more than one Match screen is built from.
 *
 * They used to sit in `MatchApp` beside everything else, which was fine while
 * the lobby lived there too. Now that the lobby is its own folder, anything
 * both of them use has to live somewhere neither owns — importing these back
 * out of `MatchApp` would make the two modules import each other.
 */

/** One username field: pasted links and a leading @ are tidied as you type. */
export function HandleInput({
  site,
  value,
  onChange,
}: {
  site: Site;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <span className={cn('flex items-center', FIELD)}>
      <span className="w-24 shrink-0 pl-4 font-mono text-[12px] uppercase tracking-[0.12em] text-white/45">
        {SITES[site].name}
      </span>
      <span className="font-mono text-[16px] text-white/45">@</span>
      <input
        value={value}
        onChange={(event) =>
          onChange(
            event.target.value
              .replace(/^(https?:\/\/)?(www\.)?(x|twitter|instagram)\.com\//i, '')
              .replace(/^@/, ''),
          )
        }
        placeholder="username"
        aria-label={SITES[site].field}
        autoComplete="off"
        autoCapitalize="none"
        className="w-full bg-transparent px-2 py-3.5 font-mono text-[16px] outline-none placeholder:text-white/25"
      />
    </span>
  );
}

export function HandlesEditor({
  value,
  onSave,
  cta = 'Save',
}: {
  value: MatchHandles;
  onSave: (handles: MatchHandles) => Promise<boolean>;
  cta?: string;
}) {
  const [draft, setDraft] = useState(value);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-2"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        await onSave({ x: draft.x.trim(), instagram: draft.instagram.trim() });
        setBusy(false);
      }}
    >
      <HandleInput site="x" value={draft.x} onChange={(x) => setDraft({ ...draft, x })} />
      <HandleInput
        site="instagram"
        value={draft.instagram}
        onChange={(instagram) => setDraft({ ...draft, instagram })}
      />
      <button
        type="submit"
        disabled={busy || (!draft.x.trim() && !draft.instagram.trim())}
        className={cn(QUIET, 'w-full py-3')}
      >
        {cta}
      </button>
    </form>
  );
}

/** Opens their profile in the X or Instagram app, or the site. */
export function OpenLink({ href, site, solid = false }: { href: string; site: Site; solid?: boolean }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-block shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-semibold',
        solid
          ? 'bg-[#f4f2ee] text-[#0b0a09] hover:bg-white'
          : 'bg-white/[0.08] text-white/85 hover:bg-white/[0.13] hover:text-white',
      )}
    >
      Open on {SITES[site].name}
    </a>
  );
}

/** "Ping me when someone's free" — where this browser can do it. */
export function PingCard({
  online,
  profile,
  onToggle,
  compact = false,
}: {
  online: Online | null;
  profile: MatchProfile;
  onToggle: () => void;
  compact?: boolean;
}) {
  if (!online?.pushKey || !pushSupported()) {
    if (isIOS() && !isInstalled() && online?.pushKey && !compact) {
      return (
        <p className="text-center text-[13px] text-white/45">
          Add Match to your Home Screen to get pings when someone’s free.
        </p>
      );
    }
    return null;
  }
  const them = plural(other(profile.gender)).toLowerCase();
  return (
    <section
      className={cn(
        CARD,
        'flex items-center justify-between gap-4',
        compact && 'mx-auto mt-6 max-w-sm p-4 text-left',
      )}
    >
      <div>
        <p className="text-[15px] font-medium">Ping me when someone’s free</p>
        <p className="mt-0.5 text-[13px] text-white/50">
          A notification when {them} come on — at most once a night.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={profile.pings}
        aria-label="Ping me when someone’s free"
        onClick={onToggle}
        className={cn(
          'relative h-8 w-[52px] shrink-0 rounded-full transition-colors',
          profile.pings ? LOVE : 'bg-white/[0.12]',
        )}
      >
        <span
          className={cn(
            'absolute top-1 size-6 rounded-full bg-[#f4f2ee] shadow-[0_2px_8px_rgb(0_0_0_/_0.3)] transition-[left]',
            profile.pings ? 'left-6' : 'left-1',
          )}
        />
      </button>
    </section>
  );
}

/** Install Match to the home screen: the browser's own offer, or iPhone steps. */
export function InstallCard() {
  const { canInstall, install } = useInstallPrompt();
  if (isInstalled()) return null;
  if (canInstall) {
    return (
      <section className={cn(CARD, 'flex items-center justify-between gap-4')}>
        <div>
          <p className="text-[15px] font-medium">Get Match on your home screen</p>
          <p className="mt-0.5 text-[13px] text-white/50">
            Opens like an app, straight to the lobby.
          </p>
        </div>
        <button type="button" onClick={() => void install()} className={cn(QUIET, 'px-5 py-3')}>
          Install
        </button>
      </section>
    );
  }
  if (isIOS()) {
    return (
      <section className={CARD}>
        <p className="text-[15px] font-medium">Get Match on your home screen</p>
        <p className="mt-1 text-[13px] leading-relaxed text-white/55">
          In Safari, tap <b className="text-white">Share</b>, then{' '}
          <b className="text-white">Add to Home Screen</b>.
        </p>
      </section>
    );
  }
  return null;
}

/** The section a person is in, and how to ask for it to be changed. */
export function SectionCard({
  profile,
  onRequest,
}: {
  profile: MatchProfile;
  onRequest: (note: string) => Promise<boolean>;
}) {
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <section className="text-center text-[13px] text-white/45">
      <p>
        You’re in the {profile.gender === 'male' ? 'men’s' : 'women’s'} section.{' '}
        {profile.sectionRequested ? (
          <span className="text-white/70">Change requested — we’ll switch it if it’s right.</span>
        ) : (
          !asking && (
            <button
              type="button"
              onClick={() => setAsking(true)}
              className="underline underline-offset-4 hover:text-white/70"
            >
              Chose wrong? Ask to change
            </button>
          )
        )}
      </p>
      {asking && !profile.sectionRequested && (
        <form
          className="mx-auto mt-3 max-w-sm space-y-2 text-left"
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            if (await onRequest(note.trim())) setAsking(false);
            setBusy(false);
          }}
        >
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={300}
            rows={2}
            placeholder="Anything we should know? (optional)"
            className={cn(
              FIELD,
              'w-full px-4 py-3 text-[14px] text-white placeholder:text-white/30',
            )}
          />
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={cn(QUIET, 'px-5 py-2.5')}>
              Send request
            </button>
            <button
              type="button"
              onClick={() => setAsking(false)}
              className="px-3 text-[13px] text-white/55 hover:text-white"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
