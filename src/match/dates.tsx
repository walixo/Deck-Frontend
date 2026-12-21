import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { MatchDate, MatchDateKind, MatchDatePlan } from './matchApi';
import { VerifiedMark } from './money';
import { CARD, CHIP, EYEBROW, FIELD, LABEL, LINK, PRIMARY, QUIET } from './styles';

/**
 * "Go on a date": the button after a call, the dates in the lobby, and the
 * planner. Two people who both tapped plan an in-person date here — one
 * proposes a day, a time and a kind of place, the other accepts or proposes
 * another. Match keeps the plan; it never arranges or checks the meeting, so
 * the safety notes travel with every date.
 */

const KINDS: { kind: MatchDateKind; name: string; emoji: string }[] = [
  { kind: 'coffee', name: 'Coffee', emoji: '☕' },
  { kind: 'food', name: 'Food', emoji: '🍲' },
  { kind: 'drinks', name: 'Drinks', emoji: '🍹' },
  { kind: 'walk', name: 'A walk', emoji: '🌳' },
  { kind: 'activity', name: 'An activity', emoji: '🎳' },
];
/* A chosen chip. `!` because CHIP's own background comes later in the stylesheet. */
const PICKED = 'bg-[#ff5c8a]/85! text-white hover:bg-[#ff5c8a]/85!';
const kindOf = (kind: MatchDateKind) => KINDS.find((entry) => entry.kind === kind)!;

const DAY_MS = 24 * 60 * 60 * 1000;
const lagos = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', ...options });
/** A Lagos date as YYYY-MM-DD, `days` from today. */
const lagosDay = (days: number) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(Date.now() + days * DAY_MS);
/** Noon on that Lagos day, as an instant, for formatting. */
const noonOf = (day: string) => new Date(`${day}T12:00:00+01:00`);

/** "Today", "Tomorrow" or "Sat 21 Dec". */
function dayName(day: string): string {
  if (day === lagosDay(0)) return 'Today';
  if (day === lagosDay(1)) return 'Tomorrow';
  return lagos({ weekday: 'short', day: 'numeric', month: 'short' }).format(noonOf(day));
}
/** "4pm", "4:30pm". */
function timeName(time: string): string {
  const [hour, minute] = time.split(':').map(Number);
  return `${hour % 12 || 12}${minute ? `:${String(minute).padStart(2, '0')}` : ''}${hour < 12 ? 'am' : 'pm'}`;
}
/** "Sat 21 Dec · 4pm · ☕ Coffee at Café Neo". */
function planLine(plan: MatchDatePlan): string {
  const kind = kindOf(plan.kind);
  return `${dayName(plan.day)} · ${timeName(plan.time)} · ${kind.emoji} ${kind.name}${plan.place ? ` at ${plan.place}` : ''}`;
}
const who = (date: MatchDate) => (date.them.handle ? `@${date.them.handle}` : 'Your match');

/* Half hours from 8am to 9pm: public places, sociable hours. */
const TIMES = Array.from({ length: 27 }, (_, index) => {
  const minutes = 8 * 60 + index * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${minutes % 60 ? '30' : '00'}`;
});

/** After a call: "Go on a date", and what came of it. */
export function DateButton({
  said,
  mutual,
  busy,
  onSay,
  onPlan,
}: {
  said: boolean;
  mutual: boolean;
  busy: boolean;
  onSay: () => void;
  onPlan: () => void;
}) {
  if (mutual) {
    return (
      <div className="mx-auto mt-6 max-w-sm rounded-[18px] bg-[#ff5c8a]/[0.14] px-4 py-4">
        <p className="text-[15px] font-semibold text-[#ffb3c4]">You both want a date 💘</p>
        <button type="button" onClick={onPlan} className={cn(PRIMARY, 'mt-3 w-full py-3.5')}>
          Plan it
        </button>
      </div>
    );
  }
  if (said) {
    return (
      <p className="mx-auto mt-6 max-w-sm text-[14px] text-white/55">
        Asked. If they want a date too, you’ll both be told. They won’t know otherwise.
      </p>
    );
  }
  return (
    <button
      type="button"
      onClick={onSay}
      disabled={busy}
      className={cn(QUIET, 'mx-auto mt-6 py-3 text-[14px]')}
    >
      💘 Go on a date
    </button>
  );
}

/** The lobby's dates: plans waiting on someone, and dates that are set. */
export function DatesSection({
  dates,
  busy,
  onPlan,
  onAccept,
  onCancel,
}: {
  dates: MatchDate[];
  busy: string | null;
  onPlan: (date: MatchDate) => void;
  onAccept: (date: MatchDate) => void;
  onCancel: (date: MatchDate) => void;
}) {
  if (!dates.length) return null;
  return (
    <section>
      <p className={LABEL}>Your dates</p>
      <ul className="mt-3 space-y-3">
        {dates.map((date) => (
          <li key={date.id} className={CARD}>
            <div className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2 font-mono text-[16px]">
                <span className="truncate">{who(date)}</span>
                {date.them.verified && <VerifiedMark />}
              </span>
              <span
                className={cn(
                  'shrink-0 rounded-full px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em]',
                  date.status === 'set'
                    ? 'bg-[#5dcaa5]/[0.16] text-[#5dcaa5]'
                    : 'bg-white/[0.08] text-white/60',
                )}
              >
                {date.status === 'set' ? 'It’s a date' : 'Planning'}
              </span>
            </div>

            {date.plan ? (
              <p className="mt-3 text-[17px] font-medium leading-snug tracking-[-0.01em]">
                {planLine(date.plan)}
              </p>
            ) : (
              <p className="mt-3 text-[15px] text-white/60">
                You both want a date. Suggest a day, a time and a kind of place.
              </p>
            )}

            {date.status === 'planning' && date.plan && (
              <p className="mt-1 text-[13px] text-white/50">
                {date.plan.mine ? 'Waiting for them to accept.' : 'They suggested this.'}
              </p>
            )}

            {date.status === 'set' && <SafetyNotes date={date} />}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {date.status === 'planning' && date.plan && !date.plan.mine && (
                <button
                  type="button"
                  disabled={busy === date.id}
                  onClick={() => onAccept(date)}
                  className={cn(PRIMARY, 'px-5 py-3 text-[14px]')}
                >
                  Accept
                </button>
              )}
              <button
                type="button"
                disabled={busy === date.id}
                onClick={() => onPlan(date)}
                className={cn(QUIET, 'px-5 py-3 text-[14px]')}
              >
                {!date.plan ? 'Suggest a plan' : 'Suggest another'}
              </button>
              <button
                type="button"
                disabled={busy === date.id}
                onClick={() => onCancel(date)}
                className={cn(LINK, 'ml-auto text-white/45 hover:text-white/70')}
              >
                Call it off
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** What to keep in mind, and a one-tap way to tell a friend where you'll be. */
function SafetyNotes({ date }: { date: MatchDate }) {
  const [told, setTold] = useState(false);
  const text = `I’m going on a date from Match: ${date.plan ? planLine(date.plan) : ''}, with ${who(date)}.`;
  return (
    <div className="mt-4 rounded-[18px] bg-white/[0.05] px-4 py-3.5">
      <p className={EYEBROW}>Before you go</p>
      <ul className="mt-2 space-y-1 text-[13px] leading-relaxed text-white/65">
        <li>Meet somewhere public, and get yourself there and back.</li>
        <li>Tell a friend where you’ll be and when.</li>
        <li>Leave whenever you like. If anything feels wrong, report them on Match.</li>
      </ul>
      <button
        type="button"
        onClick={async () => {
          try {
            if (navigator.share) await navigator.share({ text });
            else await navigator.clipboard.writeText(text);
            setTold(true);
          } catch {
            /* Closed the share sheet: nothing to do. */
          }
        }}
        className={cn(LINK, 'mt-2.5')}
      >
        {told ? 'Shared ✓' : 'Tell a friend'}
      </button>
    </div>
  );
}

/** Suggests a plan: a day in the next week, a time, a kind of place and, if you like, where. */
export function DatePlanner({
  date,
  onSave,
  onClose,
}: {
  date: MatchDate;
  onSave: (plan: MatchDatePlan) => Promise<string | null>;
  onClose: () => void;
}) {
  const days = Array.from({ length: 7 }, (_, index) => lagosDay(index));
  const [plan, setPlan] = useState<MatchDatePlan>(() => ({
    day: date.plan?.day && date.plan.day >= days[0] ? date.plan.day : days[1],
    time: date.plan?.time ?? '16:00',
    kind: date.plan?.kind ?? 'coffee',
    place: date.plan?.place ?? '',
  }));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Plan a date"
      className="fixed inset-0 z-50 grid place-items-end bg-black/60 p-4 backdrop-blur-sm sm:place-items-center"
    >
      <form
        className="max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-[28px] border border-white/12 bg-[#18141a]/95 p-6 shadow-[0_40px_100px_rgb(0_0_0_/_0.5)]"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          const wrong = await onSave(plan);
          setBusy(false);
          if (wrong) setProblem(wrong);
        }}
      >
        <h2 className="text-[22px] font-semibold tracking-[-0.03em]">Plan a date</h2>
        <p className="mt-1 text-[13px] text-white/55">
          With {who(date)}. They’ll accept it or suggest another.
        </p>

        <p className={cn(LABEL, 'mt-5')}>Day</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {days.map((day) => (
            <button
              key={day}
              type="button"
              onClick={() => setPlan({ ...plan, day })}
              aria-pressed={plan.day === day}
              className={cn(CHIP, 'px-3.5 py-2 text-[13px]', plan.day === day && PICKED)}
            >
              {dayName(day)}
            </button>
          ))}
        </div>

        <label className="mt-5 block">
          <span className={LABEL}>Time · Lagos</span>
          <select
            value={plan.time}
            onChange={(event) => setPlan({ ...plan, time: event.target.value })}
            className={cn(FIELD, 'mt-2 block w-full px-4 py-3 text-[15px] [color-scheme:dark]')}
          >
            {TIMES.map((time) => (
              <option key={time} value={time}>
                {timeName(time)}
              </option>
            ))}
          </select>
        </label>

        <p className={cn(LABEL, 'mt-5')}>Kind of place</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {KINDS.map((entry) => (
            <button
              key={entry.kind}
              type="button"
              onClick={() => setPlan({ ...plan, kind: entry.kind })}
              aria-pressed={plan.kind === entry.kind}
              className={cn(
                CHIP,
                'px-3.5 py-2 font-sans text-[14px]',
                plan.kind === entry.kind && PICKED,
              )}
            >
              {entry.emoji} {entry.name}
            </button>
          ))}
        </div>

        <label className="mt-5 block">
          <span className={LABEL}>Where · optional</span>
          <input
            value={plan.place}
            onChange={(event) => setPlan({ ...plan, place: event.target.value })}
            maxLength={80}
            placeholder="A public place, e.g. Café Neo, Lekki"
            className={cn(
              FIELD,
              'mt-2 block w-full px-4 py-3 text-[15px] placeholder:text-white/30',
            )}
          />
        </label>

        <p className="mt-4 text-[12px] leading-relaxed text-white/45">
          Pick somewhere public. Match never shares your location or phone number.
        </p>
        {problem && <p className="mt-3 text-[13px] text-[#ffb3c4]">{problem}</p>}
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onClose} className={cn(QUIET, 'flex-1 px-4')}>
            Cancel
          </button>
          <button type="submit" disabled={busy} className={cn(PRIMARY, 'flex-1 px-4')}>
            {busy ? 'Sending…' : 'Send'}
          </button>
        </div>
      </form>
    </div>
  );
}
