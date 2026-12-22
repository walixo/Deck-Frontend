import type { Gender, MatchAbout, MatchGift, MatchHandles } from './matchApi';

/**
 * Match's small pure helpers: which side is the other one, people as words,
 * Lagos times, where a username lives, and what a payment is for.
 *
 * In `parts.tsx` with the components these sit beside, they cost that file its
 * fast refresh — a module that exports both components and plain values gets
 * remounted rather than patched on every edit. Nothing here renders, so it
 * belongs in a file of its own.
 */

export const other = (gender: Gender): Gender => (gender === 'male' ? 'female' : 'male');
export const people = (gender: Gender, count: number) =>
  `${count} ${gender === 'male' ? (count === 1 ? 'man' : 'men') : count === 1 ? 'woman' : 'women'}`;
export const plural = (gender: Gender) => (gender === 'male' ? 'Men' : 'Women');

/* Times are Lagos times: Match keeps Lagos evening hours. */
export const clock = new Intl.DateTimeFormat('en-NG', {
  timeZone: 'Africa/Lagos',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});
export const timeOf = (ms: number) =>
  clock.format(ms).toLowerCase().replace(':00', '').replace(/\s/g, '');

export const SITES = {
  x: { name: 'X', field: 'X username', url: (handle: string) => `https://x.com/${handle}` },
  instagram: {
    name: 'Instagram',
    field: 'Instagram username',
    url: (handle: string) => `https://www.instagram.com/${handle}/`,
  },
} as const;
export type Site = keyof typeof SITES;

/** The usernames someone has, in a fixed order, with where each one lives. */
export const linksFor = (handles: MatchHandles) =>
  (['x', 'instagram'] as const)
    .filter((site) => handles[site])
    .map((site) => ({
      site,
      handle: handles[site],
      href: SITES[site].url(encodeURIComponent(handles[site])),
    }));

/** Why someone is being reported: what the server stores, and what it says. */
export const REPORT_REASONS: [string, string][] = [
  ['abusive', 'Rude or abusive'],
  ['sexual', 'Sexual or explicit'],
  ['underage', 'Seems under 18'],
  ['spam', 'Spam or scam'],
  ['other', 'Something else'],
];

/** Whether someone has any way to carry on after a call. */
export const canShare = (handles: MatchHandles) =>
  Boolean(handles.handle || handles.x || handles.instagram);

/** What sharing gives away, for the button: "Match handle & X". */
export const sharedNames = (handles: MatchHandles) =>
  [handles.handle ? 'Match handle' : '', ...linksFor(handles).map((l) => SITES[l.site].name)]
    .filter(Boolean)
    .join(' & ');

/** The same rule the server keeps for a Match handle, as the form's words. */
export function matchHandleProblem(handle: string): string | null {
  if (!handle) return null;
  if (!/^[a-z0-9][a-z0-9_.]{2,23}$/.test(handle) || handle.includes('..'))
    return 'Match handles are 3–24 lowercase letters, numbers, dots or underscores, starting with a letter or number.';
  return null;
}

/** What a gift bar for one call shows of the payment under way. */
export function giftPending(pending: string | null, callId: string): MatchGift | 'other' | null {
  if (!pending) return null;
  return pending.startsWith(`gift:${callId}:`) ? (pending.split(':')[2] as MatchGift) : 'other';
}

/**
 * What is wrong with an age, city and bio, in the words the form shows, or
 * null when all three will do. The server checks the same things; this only
 * saves a round trip for the common slips.
 */
export function aboutProblem(about: MatchAbout): string | null {
  const age = Number(about.age);
  if (!about.age.trim() || !Number.isInteger(age)) return 'Enter your age.';
  if (age < 18) return 'Match is for people 18 and over.';
  if (age > 99) return 'Enter your real age.';
  if (!about.city.trim()) return 'Enter your city.';
  if (!about.bio.trim()) return 'Write a line about yourself.';
  return null;
}
