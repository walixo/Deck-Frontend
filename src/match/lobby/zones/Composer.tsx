import { useId, useState, type KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';
import { ZONE_POST_MAX, type MatchZone } from '../../matchApi';
import { FIELD } from '../../styles';

/**
 * Writing a post or a reply. It opens up once someone starts, and with
 * several zones to choose from it asks which one the post is for.
 */
export function Composer({
  placeholder,
  action,
  zones = [],
  onSend,
}: {
  placeholder: string;
  action: string;
  /** Where it could go, when that isn't settled already. */
  zones?: MatchZone[];
  /** False keeps the words, to fix and send again. */
  onSend: (text: string, zone: string | undefined) => Promise<boolean>;
}) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<string>();
  const label = useId();
  const zone = zones.find((one) => one.slug === picked)?.slug ?? zones[0]?.slug;
  const left = ZONE_POST_MAX - text.length;
  const ready = text.trim().length >= 2 && left >= 0 && !busy;
  const showing = open || text.length > 0;

  const send = async () => {
    if (!ready) return;
    setBusy(true);
    const sent = await onSend(text, zone);
    setBusy(false);
    if (sent) {
      setText('');
      setOpen(false);
    }
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void send();
    }
  };

  return (
    <div className={cn(FIELD, 'px-4 py-3')}>
      <label htmlFor={label} className="sr-only">
        {placeholder}
      </label>
      {/* 16px or more, or iPhones zoom the page in when it is tapped. */}
      <textarea
        id={label}
        value={text}
        rows={showing ? 3 : 1}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
        className="block w-full resize-none bg-transparent text-[16px] leading-relaxed outline-none placeholder:text-white/40"
      />
      {showing && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <span className="flex min-w-0 flex-wrap gap-1.5">
            {zones.length > 1 &&
              zones.map((one) => (
                <button
                  key={one.slug}
                  type="button"
                  aria-pressed={one.slug === zone}
                  onClick={() => setPicked(one.slug)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-[13px] transition-colors',
                    one.slug === zone
                      ? 'bg-white text-[#201e23]'
                      : 'bg-white/[0.07] text-white/65 hover:bg-white/[0.13]',
                  )}
                >
                  {one.name}
                </button>
              ))}
          </span>
          <span className="ml-auto flex items-center gap-3">
            {left <= 60 && (
              <span
                className={cn(
                  'text-[13px] tabular-nums',
                  left < 0 ? 'text-[#ff8fab]' : 'text-white/50',
                )}
              >
                {left}
              </span>
            )}
            <button
              type="button"
              disabled={!ready}
              onClick={() => void send()}
              className="rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-[#201e23] transition-[transform,opacity] active:scale-[0.96] disabled:opacity-35"
            >
              {busy ? 'Sending…' : action}
            </button>
          </span>
        </div>
      )}
    </div>
  );
}
