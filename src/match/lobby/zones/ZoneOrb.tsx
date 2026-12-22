import { cn } from '@/lib/utils';

/**
 * Someone's face in a zone: a small two-colour orb instead of a photo, in the
 * colours of the waiting screen's orbs. The server's `tone` picks the pair,
 * so one person keeps the same orb throughout a zone.
 */
const PAIRS = [
  ['#5769f7', '#a366f0'],
  ['#a366f0', '#f0528f'],
  ['#f0528f', '#fc7347'],
  ['#fc7347', '#fcb35c'],
  ['#fcb35c', '#f0528f'],
  ['#ffe02b', '#fc7347'],
  ['#5769f7', '#f0528f'],
  ['#fcb35c', '#a366f0'],
  ['#a366f0', '#5769f7'],
  ['#ffe02b', '#f0528f'],
] as const;

export function ZoneOrb({ tone, className }: { tone: number; className?: string }) {
  const [front, back] = PAIRS[Math.floor(tone / 36) % PAIRS.length];
  return (
    <span
      aria-hidden="true"
      className={cn('block shrink-0 rounded-full', className)}
      style={{
        backgroundImage: `radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.65), transparent 34%), linear-gradient(${tone}deg, ${front} 22%, ${back} 82%)`,
        boxShadow: 'inset 0 -3px 7px rgb(0 0 0 / 0.28)',
      }}
    />
  );
}
