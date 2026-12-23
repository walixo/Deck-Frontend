import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { MatchNotice, MatchNotices } from './matchApi';

/**
 * The bell: what happened while you were away — dates, missed calls, gifts,
 * replies and bonuses. The number is what you haven't seen; opening the bell
 * clears it, and a tap on a line goes to the place it is about.
 */
export function NoticeBell({
  notices,
  onOpen,
  onGo,
}: {
  notices: MatchNotices;
  /** Opened: everything shown counts as seen. */
  onOpen: () => void;
  onGo: (notice: MatchNotice) => void;
}) {
  /* The list as it was on opening, so its new marks stay while it is read. */
  const [shown, setShown] = useState<MatchNotice[] | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const open = shown !== null;

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setShown(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setShown(null);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const { unread } = notices;
  return (
    <div ref={root}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'}
        onClick={() => {
          setShown(open ? null : notices.notices);
          if (!open) onOpen();
        }}
        className={cn(
          'relative grid size-[34px] place-items-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#ff8fab]',
          open ? 'bg-white text-[#201e23]' : 'bg-white/[0.07] text-white/75 hover:text-white',
        )}
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-[17px]"
        >
          <path d="M6 10a6 6 0 0 1 12 0c0 4.5 1.8 6 1.8 6H4.2S6 14.5 6 10z" />
          <path d="M10 19.5a2.2 2.2 0 0 0 4 0" />
        </svg>
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#ff5c8a] px-1 text-[11px] font-semibold leading-none text-[#0b0a09] tabular-nums ring-2 ring-[#1c1115]"
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {shown && (
        <section
          aria-label="Notifications"
          className="absolute inset-x-5 top-[4.25rem] z-40 max-h-[min(70dvh,32rem)] overflow-y-auto overscroll-contain rounded-[22px] border border-white/12 bg-[#18141a] p-2 shadow-[0_30px_80px_rgb(0_0_0_/_0.6)] sm:left-auto sm:w-[23rem]"
        >
          <NoticeList
            notices={shown}
            onGo={(notice) => {
              setShown(null);
              onGo(notice);
            }}
          />
        </section>
      )}
    </div>
  );
}

export function NoticeList({
  notices,
  onGo,
}: {
  notices: MatchNotice[];
  onGo: (notice: MatchNotice) => void;
}) {
  const [now] = useState(() => Date.now());
  if (!notices.length) {
    return (
      <div className="px-4 py-7 text-center">
        <p className="text-[15px] font-medium">Nothing yet</p>
        <p className="mt-1 text-[13px] leading-relaxed text-white/60">
          Dates, missed calls, gifts and replies show up here.
        </p>
      </div>
    );
  }
  return (
    <ul>
      {notices.map((notice) => (
        <li key={notice.id}>
          <button
            type="button"
            onClick={() => onGo(notice)}
            className="flex w-full items-start gap-3 rounded-[16px] p-3 text-left outline-none transition-colors hover:bg-white/[0.07] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#ff8fab]"
          >
            <span
              className={cn(
                'grid size-10 shrink-0 place-items-center rounded-[12px]',
                notice.unread ? 'bg-[#ff5c8a]/25 text-[#ffb3c4]' : 'bg-white/[0.08] text-white/70',
              )}
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
              >
                {ICONS[notice.kind]}
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium leading-snug tracking-[-0.01em]">
                {notice.title}
                {notice.unread && <span className="sr-only"> (new)</span>}
              </span>
              {notice.body && (
                <span className="mt-0.5 block text-[13px] leading-snug text-white/60">
                  {notice.body}
                </span>
              )}
            </span>
            <span className="shrink-0 pt-0.5 text-[12px] text-white/55 tabular-nums">
              {since(notice.at, now)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

const ICONS: Record<MatchNotice['kind'], ReactNode> = {
  date: (
    <path
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
      d="M8 5.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM16 5.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z"
    />
  ),
  missed: (
    <>
      <path d="M6.6 3h2.6l1.4 4.9L8.5 10a13 13 0 0 0 5.5 5.5l2.1-2.1 4.9 1.4v2.6A2.6 2.6 0 0 1 18.4 20 14.9 14.9 0 0 1 4 5.6 2.6 2.6 0 0 1 6.6 3z" />
      <path d="M20 3.5l-5 5M15.5 4v4.5H20" />
    </>
  ),
  gift: (
    <path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C9 7 7.5 5.8 7.5 4.5S10.5 2.5 12 7c1.5-4.5 4.5-3.8 4.5-2.5S15 7 12 7z" />
  ),
  reply: <path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4 19.5l1.4-4.6A7.5 7.5 0 1 1 20 11.5z" />,
  invite: <path d="M12 5v14M5 12h14" />,
};

/** "Now", "5m", "3h", "2d". */
function since(at: string, now: number): string {
  const minutes = Math.floor((now - Date.parse(at)) / 60_000);
  if (minutes < 1) return 'Now';
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}h`;
  return `${Math.floor(minutes / (24 * 60))}d`;
}
