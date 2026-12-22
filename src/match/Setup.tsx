import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/components/deckgames/motion';
import { RequestError } from '@/lib/api';
import { cn } from '@/lib/utils';
import { AgeSlider, BigCheck, ZoneChips } from './controls';
import { guessCountry } from './countries';
import { forgetInviteCode, pendingInviteCode } from './credit';
import {
  matchApi,
  type Gender,
  type MatchHandles,
  type MatchProfile,
  type MatchZones,
} from './matchApi';
import { CountrySelect } from './money';
import { CityAndBio, HandleInput, MatchHandleInput } from './parts';
import { GLOW, LOVE, PRIMARY } from './styles';
import { useMorph } from './useMorph';
import { matchHandleProblem } from './util';

/**
 * First visit: six short questions, one at a time, each answered with a
 * control the last one turned into. Nothing is saved until the end, and going
 * back keeps every answer.
 */
type Step = 'gender' | 'age' | 'zones' | 'about' | 'handles' | 'adult';
const STEPS: Step[] = ['gender', 'age', 'zones', 'about', 'handles', 'adult'];

const WORDS: Record<Step, { title: string; line: string }> = {
  gender: {
    title: 'I am a…',
    line: 'You can’t switch this yourself later. If you choose wrong, ask us to change it.',
  },
  age: { title: 'How old are you?', line: 'Slide to about right, then tap − or + for the year.' },
  zones: {
    title: 'What are you into?',
    line: 'Each one is a zone: people talking about it, and a better chance of matching with them.',
  },
  about: {
    title: 'A little about you',
    line: 'We match you within your country first.',
  },
  handles: {
    title: 'Ways to stay in touch',
    line: 'Optional, and you can add them later. You need one to swap with someone you like.',
  },
  adult: { title: 'One last thing', line: 'Match is for adults only.' },
};

/** The question a refused answer belongs to, so it can be shown there. */
const STEP_OF: Record<string, Step> = {
  gender: 'gender',
  age: 'age',
  city: 'about',
  bio: 'about',
  country: 'about',
  x: 'handles',
  instagram: 'handles',
  handle: 'handles',
};

export function Setup({
  onDone,
  onSignOut,
}: {
  onDone: (profile: MatchProfile) => void;
  onSignOut: () => void;
}) {
  const [step, setStep] = useState<Step>('gender');
  const [gender, setGender] = useState<Gender | null>(null);
  const [age, setAge] = useState<number | null>(null);
  const [zones, setZones] = useState<MatchZones | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [country, setCountry] = useState(guessCountry);
  const [about, setAbout] = useState({ city: '', bio: '' });
  const [handles, setHandles] = useState<MatchHandles>({ x: '', instagram: '', handle: '' });
  const [adult, setAdult] = useState(false);
  /* A friend's invite link, opened before signing in. */
  const [invite] = useState(pendingInviteCode);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const { stage, capture } = useMorph(step, useReducedMotion());
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let live = true;
    /* Without the list, that question is left out: zones can be joined later. */
    matchApi
      .zones()
      .then((found) => live && setZones(found))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  const steps = STEPS.filter((one) => one !== 'zones' || zones);
  const at = steps.indexOf(step);

  const show = (next: Step, why = '') => {
    capture();
    setStep(next);
    setProblem(why);
    window.scrollTo({ top: 0, behavior: 'instant' });
    /* Read out the new question; `preventScroll` keeps the page still. */
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  };

  /** What is missing from the question on screen, or null to go on. */
  const missing = (): string | null => {
    if (step === 'gender' && !gender) return 'Choose whether you are a man or a woman.';
    if (step === 'age' && age === null) return 'Slide to your age.';
    if (step === 'about' && !about.city.trim()) return 'Enter your city.';
    if (step === 'about' && !about.bio.trim()) return 'Write a line about yourself.';
    if (step === 'handles') return matchHandleProblem(handles.handle);
    if (step === 'adult' && !adult) return 'Match is for people 18 and over.';
    return null;
  };

  const finish = async () => {
    setBusy(true);
    try {
      onDone(
        await matchApi.create({
          gender: gender!,
          x: handles.x.trim(),
          instagram: handles.instagram.trim(),
          handle: handles.handle || undefined,
          country,
          age: age!,
          city: about.city.trim(),
          bio: about.bio.trim(),
          adult: true,
          zones: picked.length ? picked : undefined,
          invite: invite || undefined,
        }),
      );
      forgetInviteCode();
    } catch (error) {
      setBusy(false);
      const field = error instanceof RequestError ? error.fields[0] : undefined;
      const words =
        field?.message ?? (error instanceof RequestError ? error.message : 'Something went wrong.');
      const where = field && STEP_OF[field.field];
      if (where) show(where, words);
      else setProblem(words);
    }
  };

  const skipping =
    (step === 'zones' && !picked.length) ||
    (step === 'handles' && !handles.handle && !handles.x.trim() && !handles.instagram.trim());

  return (
    <form
      noValidate
      className="flex w-full max-w-[30rem] flex-1 flex-col self-center pt-3 sm:max-h-[42rem]"
      onSubmit={(event) => {
        event.preventDefault();
        /* A double tap mustn't answer the next question before it is read. */
        if (busy || stage.current?.dataset.morphing !== undefined) return;
        const wrong = missing();
        if (wrong) return setProblem(wrong);
        if (at === steps.length - 1) void finish();
        else show(steps[at + 1]);
      }}
    >
      <div className="flex h-11 items-center gap-4">
        {at > 0 && (
          <button
            type="button"
            aria-label="Back"
            disabled={busy}
            onClick={() => show(steps[at - 1])}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-white/[0.08] text-[20px] transition-colors hover:bg-white/[0.14]"
          >
            ‹
          </button>
        )}
        <div
          role="progressbar"
          aria-label="Setup"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={at + 1}
          aria-valuetext={`Question ${at + 1} of ${steps.length}`}
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.1]"
        >
          <div
            className={cn(
              'h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none',
              LOVE,
            )}
            style={{ width: `${((at + 1) / steps.length) * 100}%` }}
          />
        </div>
      </div>

      <div key={step} className="animate-[match-feed_360ms_ease-out] motion-reduce:animate-none">
        <h1
          ref={heading}
          tabIndex={-1}
          className="mt-8 text-[clamp(2.1rem,9vw,3rem)] font-semibold leading-[1.02] tracking-[-0.05em] outline-none"
        >
          {WORDS[step].title}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-white/60">{WORDS[step].line}</p>
        {step === 'gender' && invite && (
          <p className="mt-3 text-[14px] text-[#5dcaa5]">
            A friend invited you — you’ll both get free credit after your first call.
          </p>
        )}
      </div>

      <div ref={stage} className="relative isolate mt-9">
        {step === 'gender' && (
          <div className="grid grid-cols-2 gap-4" role="radiogroup" aria-label="I am a">
            {(['male', 'female'] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                data-shape=""
                aria-checked={gender === value}
                onClick={() => {
                  setGender(value);
                  setProblem('');
                }}
                className={cn(
                  'rounded-[24px] px-5 py-9 text-left transition-[background-color,box-shadow,transform] active:scale-[0.98]',
                  gender === value
                    ? cn(LOVE, GLOW, 'text-white')
                    : 'bg-white/[0.08] hover:bg-white/[0.12]',
                )}
              >
                <span className="block text-[30px] font-semibold tracking-[-0.04em]">
                  {value === 'male' ? 'Man' : 'Woman'}
                </span>
                <span
                  className={cn(
                    'mt-1 block text-[13px]',
                    gender === value ? 'text-white/85' : 'text-white/55',
                  )}
                >
                  Matched with {value === 'male' ? 'women' : 'men'}
                </span>
              </button>
            ))}
          </div>
        )}
        {step === 'age' && (
          <AgeSlider
            value={age}
            onChange={(next) => {
              setAge(next);
              setProblem('');
            }}
          />
        )}
        {step === 'zones' && zones && (
          <>
            <ZoneChips
              max={zones.max}
              zones={zones.zones.map((zone) => ({ ...zone, joined: picked.includes(zone.slug) }))}
              onToggle={(slug) =>
                setPicked((current) =>
                  current.includes(slug)
                    ? current.filter((one) => one !== slug)
                    : [...current, slug],
                )
              }
            />
            <p className="mt-4 text-[13px] text-white/50 tabular-nums" aria-live="polite">
              {picked.length ? `${picked.length} of ${zones.max} chosen` : `Up to ${zones.max}`}
            </p>
          </>
        )}
        {step === 'about' && (
          <div className="space-y-2">
            <CountrySelect value={country} onChange={setCountry} className="w-full" />
            <CityAndBio value={about} onChange={(change) => setAbout({ ...about, ...change })} />
          </div>
        )}
        {step === 'handles' && (
          <div className="space-y-2">
            <MatchHandleInput
              value={handles.handle}
              onChange={(handle) => setHandles({ ...handles, handle })}
            />
            <p className="px-1 pb-2 text-[13px] leading-relaxed text-white/50">
              A Match handle stays on Match: only people you swap with see it, and they can call you
              back with it. No need to share your X or Instagram.
            </p>
            <HandleInput
              site="x"
              value={handles.x}
              onChange={(x) => setHandles({ ...handles, x })}
            />
            <HandleInput
              site="instagram"
              value={handles.instagram}
              onChange={(instagram) => setHandles({ ...handles, instagram })}
            />
          </div>
        )}
        {step === 'adult' && (
          <BigCheck
            checked={adult}
            onChange={(next) => {
              setAdult(next);
              setProblem('');
            }}
          >
            I’m 18 or older. I understand calls usually connect my browser directly to the other
            person’s, so each can see the other’s network address, and that calls are never
            recorded.
          </BigCheck>
        )}
      </div>

      <div className="mt-auto pt-9">
        <p role="alert" className="min-h-6 pb-3 text-center text-[14px] text-[#ffb3c4]">
          {problem}
        </p>
        <button type="submit" disabled={busy} className={cn(PRIMARY, 'w-full')}>
          {busy ? 'Saving…' : step === 'adult' ? 'Start' : skipping ? 'Skip for now' : 'Continue'}
        </button>
        {/* Signed in with the wrong Google account? This is the only way back. */}
        <p className="mt-4 text-center text-[13px] text-white/50">
          Wrong account?{' '}
          <button
            type="button"
            onClick={onSignOut}
            className="font-medium text-white/80 underline underline-offset-4 hover:text-white"
          >
            Sign out
          </button>
        </p>
      </div>
    </form>
  );
}
