import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { MatchSettingChange } from '../matchApi';
import { CARD, LABEL, LINK, QUIET } from '../styles';

/**
 * Tells people who joined before it that the privacy policy changed, as the
 * policy promises. Shown until they close it, then never again on any device:
 * the version is kept on their profile (`MATCH_POLICY` on the server).
 */
export function PolicyNotice({
  version,
  onSave,
}: {
  version: string;
  onSave: (change: MatchSettingChange) => Promise<boolean>;
}) {
  const [saving, setSaving] = useState(false);
  const close = async () => {
    setSaving(true);
    await onSave({ policySeen: version });
    setSaving(false);
  };
  return (
    <section aria-labelledby="policy-notice" className={CARD}>
      <p className={LABEL}>Privacy</p>
      <h2 id="policy-notice" className="mt-1.5 text-[18px] font-semibold tracking-[-0.03em]">
        We’ve updated our privacy policy and terms
      </h2>
      <ul className="mt-3 list-disc space-y-1.5 pl-4 text-[14px] leading-relaxed text-white/70 marker:text-[#ff8fab]">
        <li>
          <b className="font-semibold text-white">Temi, our AI.</b> If you call her, your voice goes
          through Match to Google, which may keep what’s said for up to 55 days.
        </li>
        <li>
          <b className="font-semibold text-white">Dates and email alerts.</b> We’ve added what we
          keep for these.
        </li>
        <li>
          <b className="font-semibold text-white">Calls with people</b> haven’t changed: still never
          recorded.
        </li>
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button
          type="button"
          onClick={() => void close()}
          disabled={saving}
          className={cn(QUIET, 'px-5 py-2.5 text-[14px]')}
        >
          Got it
        </button>
        <a href="/privacy" target="_blank" rel="noreferrer" className={LINK}>
          Read the policy
        </a>
        <a href="/terms" target="_blank" rel="noreferrer" className={LINK}>
          Terms
        </a>
      </div>
    </section>
  );
}
