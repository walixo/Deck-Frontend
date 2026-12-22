import { RequestError } from '@/lib/api';

/** What to tell someone when a request fails: the reason their words were refused, if that's why. */
export const said = (error: unknown) =>
  (error instanceof RequestError && error.fields[0]?.message) ||
  (error instanceof Error ? error.message : 'That didn’t work. Try again.');
