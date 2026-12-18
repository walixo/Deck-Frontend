import { useEffect, useState } from 'react';
import { tvApi, type TvNow } from './tvApi';

/**
 * What is on air, kept current.
 *
 * Asks the server, then asks again exactly when the answer runs out — the
 * moment the current video ends or a programme starts — rather than polling.
 * A safety re-ask every five minutes covers a schedule edited by staff while
 * someone is watching.
 *
 * `skew` is how far this device's clock is from the server's. Phones are often
 * minutes out, and a player that trusted its own clock would join every show
 * at the wrong point; every "where should we be" sum below adds it back.
 */
export function useOnAir(): { now: TvNow | null; skew: number; error: boolean } {
  const [now, setNow] = useState<TvNow | null>(null);
  const [skew, setSkew] = useState(0);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const ask = async (): Promise<void> => {
      const sent = Date.now();
      try {
        const answer = await tvApi.now();
        if (cancelled) return;
        const received = Date.now();
        /* The server read its clock roughly halfway through the round trip. */
        const offset = new Date(answer.serverNow).getTime() - (sent + received) / 2;
        setSkew(offset);
        setNow(answer);
        setError(false);
        const wait = new Date(answer.until).getTime() - offset - Date.now();
        timer = setTimeout(() => void ask(), Math.min(Math.max(wait + 250, 1_000), 5 * 60_000));
      } catch {
        if (cancelled) return;
        setError(true);
        timer = setTimeout(() => void ask(), 15_000);
      }
    };

    void ask();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return { now, skew, error };
}

/** The clock, ticking every `everyMs` — for "is this over yet" while rendering. */
export function useClock(everyMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now;
}
