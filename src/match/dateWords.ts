/** Dates and times as Match says them. Everything is Lagos time. */

const DAY_MS = 24 * 60 * 60 * 1000;
const lagos = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', ...options });
const lagosDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Lagos',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
/** A Lagos date as YYYY-MM-DD, `days` from today. */
export const lagosDay = (days: number) => lagosDate.format(Date.now() + days * DAY_MS);
/** Noon on that Lagos day, as an instant, for formatting. */
const noonOf = (day: string) => new Date(`${day}T12:00:00+01:00`);

/** The heading a moment falls under: "Today", "Yesterday" or the weekday, and the date. */
export function dayHeading(iso: string): { key: string; name: string; date: string } {
  const at = Date.parse(iso);
  const key = lagosDate.format(at);
  return {
    key,
    name:
      key === lagosDay(0)
        ? 'Today'
        : key === lagosDay(-1)
          ? 'Yesterday'
          : lagos({ weekday: 'long' }).format(at),
    date: lagos({ day: 'numeric', month: 'short' }).format(at),
  };
}

/** "Today", "Tomorrow" or "Sat 21 Dec". */
export function dayName(day: string): string {
  if (day === lagosDay(0)) return 'Today';
  if (day === lagosDay(1)) return 'Tomorrow';
  return lagos({ weekday: 'short', day: 'numeric', month: 'short' }).format(noonOf(day));
}
/** "4pm", "4:30pm". */
export function timeName(time: string): string {
  const [hour, minute] = time.split(':').map(Number);
  return `${hour % 12 || 12}${minute ? `:${String(minute).padStart(2, '0')}` : ''}${hour < 12 ? 'am' : 'pm'}`;
}
