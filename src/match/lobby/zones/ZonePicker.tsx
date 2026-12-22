import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { MatchZone, MatchZones } from '../../matchApi';
import { PRIMARY } from '../../styles';
import { CheckIcon } from './icons';
import { ZoneOrb } from './ZoneOrb';

/** Every zone, to join or leave with a tap. A zone you are in turns white. */
export function ZonePicker({
  zones,
  onToggle,
  onDone,
}: {
  zones: MatchZones;
  onToggle: (zone: MatchZone) => Promise<void>;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const joined = zones.zones.filter((zone) => zone.joined).length;
  const full = joined >= zones.max;

  return (
    <div>
      <p className="text-[15px] leading-relaxed text-white/65">
        Pick what you’re into. You’ll see what people there are saying, and we’ll look for someone
        who shares a zone with you first.
      </p>
      <p className="mt-2 text-[13px] text-white/50 tabular-nums" aria-live="polite">
        {joined} of {zones.max} chosen
        {full && ' · leave one to join another'}
      </p>
      <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
        {zones.zones.map((zone, index) => (
          <li key={zone.slug}>
            <button
              type="button"
              aria-pressed={zone.joined}
              disabled={busy !== null || (full && !zone.joined)}
              onClick={() => {
                setBusy(zone.slug);
                void onToggle(zone).finally(() => setBusy(null));
              }}
              className={cn(
                'flex h-full min-h-[9.25rem] w-full flex-col justify-between gap-4 rounded-[22px] p-4 text-left outline-none transition-[background-color,color,transform,opacity] duration-300 ease-out active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[#ff8fab]',
                zone.joined
                  ? 'bg-white text-[#201e23]'
                  : 'bg-white/[0.09] shadow-[inset_0_0_0_1px_rgb(255_255_255_/_0.05)] enabled:hover:bg-white/[0.15]',
                full && !zone.joined && 'opacity-40',
                busy === zone.slug && 'animate-pulse',
              )}
            >
              <span className="flex w-full items-start justify-between">
                <ZoneOrb tone={index * 36} className="size-7" />
                {zone.joined && (
                  <span className="grid size-6 place-items-center rounded-full bg-[#201e23] text-white">
                    <CheckIcon className="size-3.5" />
                  </span>
                )}
              </span>
              <span className="block">
                <span className="block text-[16px] font-medium leading-tight tracking-[-0.02em]">
                  {zone.name}
                </span>
                <span className="mt-1 block text-[13px] leading-snug opacity-65">{zone.line}</span>
                {zone.members !== null && (
                  <span className="mt-1.5 block text-[12px] opacity-55 tabular-nums">
                    {zone.members.toLocaleString()} people
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-7 text-center">
        <button type="button" disabled={!joined} onClick={onDone} className={PRIMARY}>
          {joined ? 'See what people are saying' : 'Pick at least one'}
        </button>
      </div>
    </div>
  );
}
