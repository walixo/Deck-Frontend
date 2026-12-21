import { useEffect, useMemo, useState, type CSSProperties } from 'react';

/**
 * Conversation ideas that float up during a call: a nudge when a two-minute
 * chat with a stranger goes quiet. Each person sees their own — unlike the
 * icebreaker, which both share — one new idea every few seconds, drifting up
 * and fading, never in the way (they can't be tapped).
 *
 * Light and easy, like the icebreakers: nothing about money, religion,
 * politics, bodies or exes.
 */
const IDEAS = [
  'Ask what they did today',
  'Your favourite spot in your city',
  'A song you have on repeat',
  'The last thing you cooked',
  'Best street food near you',
  'A place you’d love to travel',
  'What they do for fun on weekends',
  'A film you’d watch again tonight',
  'Their go-to comfort food',
  'Something new you tried this year',
  'A hobby you picked up recently',
  'Your dream holiday, budget no object',
  'The best concert you’ve been to',
  'Morning routine — chaos or calm?',
  'A small win from this week',
  'Your favourite season, and why',
  'Football — who do they support?',
  'Tea, coffee or neither?',
  'A book or podcast you’d recommend',
  'Something that always makes you smile',
  'What they’d do with a free Friday',
  'A childhood snack you still love',
  'Beach, mountains or the city?',
  'The funniest thing you saw online lately',
  'A talent nobody guesses you have',
  'Where they grew up',
  'Your perfect Sunday',
  'An app you couldn’t live without',
  'Pets — dog, cat or no thanks?',
  'The next thing on your to-do list for fun',
];

/* The same call always starts on the same idea, and the two people in it on different ones. */
const start = (seed: string) =>
  [...seed].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7) % IDEAS.length;

const EVERY_MS = 4500;

export function FloatingIdeas({ seed }: { seed: string }) {
  const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setTick((n) => n + 1), calm ? EVERY_MS * 2 : EVERY_MS);
    return () => window.clearInterval(timer);
  }, [calm]);
  const first = start(seed);
  /* Each idea lasts two ticks, so two are ever in the air: one rising, one fading. */
  const shown = calm ? [tick] : [tick - 1, tick].filter((n) => n >= 0);
  return (
    <div aria-hidden="true" className="pointer-events-none relative mx-auto h-24 max-w-sm">
      <p className="absolute inset-x-0 top-0 font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
        Ideas to talk about
      </p>
      {shown.map((n) => {
        const right = n % 2 === 1;
        return (
          <span
            key={n}
            className={
              'absolute max-w-[62%] rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-2 text-left text-[13px] leading-snug text-white/80 shadow-[0_10px_30px_rgb(0_0_0_/_0.25)] backdrop-blur-md' +
              (calm ? '' : ' animate-[idea-drift_9s_ease-in-out_forwards] opacity-0')
            }
            style={
              {
                top: right ? '46%' : '22%',
                ...(right ? { right: '2%' } : { left: '2%' }),
                '--drift-x': right ? '8px' : '-8px',
              } as CSSProperties & Record<'--drift-x', string>
            }
          >
            <span className="mr-1.5 text-[#ff8fab]">✦</span>
            {IDEAS[(first + n) % IDEAS.length]}
          </span>
        );
      })}
    </div>
  );
}
