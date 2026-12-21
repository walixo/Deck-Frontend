/**
 * Deck TV runs on Lagos time, like Match: one schedule, one clock, wherever the
 * viewer is. Africa/Lagos is UTC+1 all year, so every time on the channel is
 * shown in Lagos, labelled as such, and never in the viewer's own zone — a
 * guide that says "8pm" must mean the same 8pm to everyone reading it.
 */

const ZONE = 'Africa/Lagos';

const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

const keyFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** "20:00" */
export const lagosTime = (at: string | Date): string => timeFormat.format(new Date(at));

/** "Thu 17 Dec" */
export const lagosDay = (at: string | Date): string => dayFormat.format(new Date(at));

/** "2026-12-17", the Lagos calendar day — for grouping the guide. */
export const lagosKey = (at: string | Date): string => keyFormat.format(new Date(at));

const DAY = 24 * 60 * 60 * 1000;
const OFFSET = 60 * 60 * 1000;

/** The instant Lagos's day containing `at` began, `plusDays` days on. */
export function lagosMidnight(at: Date, plusDays = 0): Date {
  const shifted = at.getTime() + OFFSET;
  return new Date(Math.floor(shifted / DAY) * DAY - OFFSET + plusDays * DAY);
}

/** "1h 05m", "42m" or, under a minute, "15s" */
export function runtime(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const minutes = Math.round(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${String(minutes % 60).padStart(2, '0')}m` : `${minutes}m`;
}

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
