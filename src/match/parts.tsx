import { useState } from 'react';
import { cn } from '@/lib/utils';
import { isIOS, isInstalled, pushSupported, useInstallPrompt } from './device';
import { CARD, FIELD, LABEL, LINK, LOVE, QUIET } from './styles';
import {
  BIO_MAX,
  type MatchAbout,
  type MatchHandles,
  type MatchProfile,
  type MatchSettingChange,
  type MatchEmailAlerts,
  type Online,
} from './matchApi';
import { SITES, aboutProblem, matchHandleProblem, other, plural, type Site } from './util';

/**
 * The pieces more than one Match screen is built from.
 *
 * They used to sit in `MatchApp` beside everything else, which was fine while
 * the lobby lived there too. Now that the lobby is its own folder, anything
 * both of them use has to live somewhere neither owns — importing these back
 * out of `MatchApp` would make the two modules import each other.
 */

/**
 * The Match handle field: lowercase as you type, no @. It's the one
 * username that lives on Match, so it says so.
 */
export function MatchHandleInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <span className={cn('flex items-center', FIELD)}>
      <span className="w-28 shrink-0 pl-4 font-mono text-[12px] uppercase tracking-[0.12em] text-[#ff8fab]">
        Match
      </span>
      <span className="font-mono text-[16px] text-white/45">@</span>
      <input
        value={value}
        onChange={(event) =>
          onChange(
            event.target.value
              .toLowerCase()
              .replace(/^@/, '')
              .replace(/[^a-z0-9_.]/g, ''),
          )
        }
        maxLength={24}
        placeholder="your handle"
        aria-label="Match handle"
        autoComplete="off"
        autoCapitalize="none"
        className="w-full bg-transparent px-2 py-3.5 font-mono text-[16px] outline-none placeholder:text-white/25"
      />
    </span>
  );
}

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
      <span className="w-28 shrink-0 pl-4 font-mono text-[12px] uppercase tracking-[0.12em] text-white/45">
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
  const [problem, setProblem] = useState('');
  return (
    <form
      className="space-y-2"
      onSubmit={async (event) => {
        event.preventDefault();
        const wrong = matchHandleProblem(draft.handle);
        if (wrong) return setProblem(wrong);
        setProblem('');
        setBusy(true);
        await onSave({
          x: draft.x.trim(),
          instagram: draft.instagram.trim(),
          handle: draft.handle,
        });
        setBusy(false);
      }}
    >
      <MatchHandleInput
        value={draft.handle}
        onChange={(handle) => setDraft({ ...draft, handle })}
      />
      <p className="px-1 pb-1 text-left text-[12px] leading-relaxed text-white/45">
        Just for Match — not your Deck or GameID name. Only people you swap with see it, and they
        can call you back with it.{value.handle ? ' You can change it once a month.' : ''}
      </p>
      <HandleInput site="x" value={draft.x} onChange={(x) => setDraft({ ...draft, x })} />
      <HandleInput
        site="instagram"
        value={draft.instagram}
        onChange={(instagram) => setDraft({ ...draft, instagram })}
      />
      {problem && <p className="text-left text-[13px] text-[#ffb3c4]">{problem}</p>}
      <button
        type="submit"
        disabled={busy || (!draft.handle && !draft.x.trim() && !draft.instagram.trim())}
        className={cn(QUIET, 'w-full py-3')}
      >
        {cta}
      </button>
    </form>
  );
}

/** Opens their profile in the X or Instagram app, or the site. */
export function OpenLink({
  href,
  site,
  solid = false,
}: {
  href: string;
  site: Site;
  solid?: boolean;
}) {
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

const EMAIL_ALERTS: { key: keyof MatchEmailAlerts; name: string; line: string }[] = [
  { key: 'dates', name: 'Date updates', line: 'A plan suggested, accepted or called off.' },
  { key: 'calls', name: 'Missed call backs', line: 'A match called you and you weren’t on.' },
  { key: 'nightly', name: 'Match opens tonight', line: 'Before 8pm, if you’ve been on lately.' },
];

/** Email alerts: three switches. Sent only while you're away from Match. */
export function EmailAlertsCard({
  profile,
  onSave,
}: {
  profile: MatchProfile;
  onSave: (change: MatchSettingChange) => Promise<boolean>;
}) {
  const alerts = profile.emailAlerts ?? { dates: true, calls: true, nightly: true };
  return (
    <section className={CARD}>
      <p className={LABEL}>Email alerts</p>
      <p className="mt-1 text-[13px] text-white/50">
        Only while you’re away from Match. Every email has a one-tap way out.
      </p>
      <ul className="mt-3 divide-y divide-white/[0.07]">
        {EMAIL_ALERTS.map(({ key, name, line }) => {
          const on = alerts[key];
          return (
            <li key={key} className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="text-[15px] font-medium">{name}</p>
                <p className="mt-0.5 text-[13px] text-white/50">{line}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={name}
                onClick={() => void onSave({ emailAlerts: { [key]: !on } })}
                className={cn(
                  'relative h-8 w-[52px] shrink-0 rounded-full transition-colors',
                  on ? LOVE : 'bg-white/[0.12]',
                )}
              >
                <span
                  className={cn(
                    'absolute top-1 size-6 rounded-full bg-[#f4f2ee] shadow-[0_2px_8px_rgb(0_0_0_/_0.3)] transition-[left]',
                    on ? 'left-6' : 'left-1',
                  )}
                />
              </button>
            </li>
          );
        })}
      </ul>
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

/** Age, city and a bio: the three inputs, as setup and the You drawer both show them. */
export function AboutFields({
  value,
  onChange,
}: {
  value: MatchAbout;
  onChange: (value: MatchAbout) => void;
}) {
  const input =
    'w-full bg-transparent px-4 py-3 text-[15px] outline-none placeholder:text-white/25';
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[6.5rem_1fr] gap-2">
        <label className={FIELD}>
          <span className="sr-only">Age</span>
          <input
            value={value.age}
            onChange={(event) =>
              onChange({ ...value, age: event.target.value.replace(/\D/g, '').slice(0, 2) })
            }
            inputMode="numeric"
            autoComplete="off"
            placeholder="Age"
            className={input}
          />
        </label>
        <label className={FIELD}>
          <span className="sr-only">City</span>
          <input
            value={value.city}
            onChange={(event) => onChange({ ...value, city: event.target.value.slice(0, 60) })}
            autoComplete="address-level2"
            placeholder="City"
            className={input}
          />
        </label>
      </div>
      <label className={cn('block', FIELD)}>
        <span className="sr-only">Bio</span>
        <textarea
          value={value.bio}
          onChange={(event) =>
            onChange({ ...value, bio: event.target.value.replace(/\n/g, ' ').slice(0, BIO_MAX) })
          }
          rows={3}
          aria-label="Bio"
          placeholder="A line about you — what you’re into, what you’d talk about for hours"
          className={cn(input, 'block resize-none leading-relaxed')}
        />
        <span
          aria-hidden="true"
          className="block px-4 pb-2.5 text-right font-mono text-[11px] text-white/35"
        >
          {value.bio.length}/{BIO_MAX}
        </span>
      </label>
    </div>
  );
}

/** Age, city and bio in the You drawer: shown, and changed in place. */
export function AboutCard({
  profile,
  onSave,
}: {
  profile: MatchProfile;
  onSave: (change: MatchSettingChange) => Promise<boolean>;
}) {
  const empty = profile.age == null && !profile.city && !profile.bio;
  const [editing, setEditing] = useState(empty);
  const [about, setAbout] = useState<MatchAbout>({
    age: profile.age == null ? '' : String(profile.age),
    city: profile.city,
    bio: profile.bio,
  });
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  const where = [profile.age == null ? '' : String(profile.age), profile.city]
    .filter(Boolean)
    .join(' · ');

  return (
    <section className={CARD}>
      <div className="flex items-center justify-between gap-3">
        <p className={LABEL}>About you</p>
        {!empty && (
          <button
            type="button"
            onClick={() => {
              setEditing(!editing);
              setProblem('');
            }}
            className={LINK}
          >
            {editing ? 'Close' : 'Change'}
          </button>
        )}
      </div>
      {editing ? (
        <div className="mt-3">
          {empty && (
            <p className="mb-3 text-[13px] text-white/55">
              New on Match: your age, your city and a line about you.
            </p>
          )}
          <AboutFields value={about} onChange={setAbout} />
          {problem && <p className="mt-2 text-[13px] text-[#ffb3c4]">{problem}</p>}
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              const wrong = aboutProblem(about);
              if (wrong) return setProblem(wrong);
              setProblem('');
              setBusy(true);
              const saved = await onSave({
                age: Number(about.age),
                city: about.city.trim(),
                bio: about.bio.trim(),
              });
              setBusy(false);
              if (saved) setEditing(false);
            }}
            className={cn(QUIET, 'mt-3 w-full px-5 py-3 text-[14px]')}
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      ) : (
        <div className="mt-2">
          {where && <p className="text-[15px]">{where}</p>}
          {profile.bio && (
            <p className="mt-1 text-[14px] leading-relaxed text-white/60">{profile.bio}</p>
          )}
        </div>
      )}
    </section>
  );
}
