import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { matchApi, onZoneNews, type MatchZonePost, type MatchZoneReply } from '../../matchApi';
import { REPORT_REASONS, timeOf } from '../../util';
import { said } from './said';
import { Composer } from './Composer';
import { RelateIcon, ReplyIcon } from './icons';
import { ZoneOrb } from './ZoneOrb';

/** "Just now", then the time of day; the day itself is the heading above. */
const saidAt = (iso: string) => {
  const at = Date.parse(iso);
  return Date.now() - at < 60_000 ? 'Just now' : timeOf(at);
};

const ACTION =
  'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] transition-colors disabled:pointer-events-none disabled:opacity-40';

/** One post: who and what at a glance, and everything said back once opened. */
export function PostRow({
  post,
  zoneName,
  member,
  open,
  threaded,
  onToggle,
  onChange,
  onGone,
  onBlocked,
  onNotice,
}: {
  post: MatchZonePost;
  /** Named only where posts from several zones are mixed. */
  zoneName: string | null;
  member: boolean;
  open: boolean;
  /** Another post follows on the same day: a line joins the two. */
  threaded: boolean;
  onToggle: () => void;
  onChange: (change: Partial<MatchZonePost>) => void;
  onGone: () => void;
  /** Someone was reported, so what they wrote should go from view. */
  onBlocked: () => void;
  onNotice: (text: string) => void;
}) {
  return (
    <li
      className={cn(
        'relative rounded-[18px] transition-colors duration-300',
        open ? 'bg-white/[0.05]' : 'hover:bg-white/[0.035]',
      )}
    >
      {threaded && (
        <span
          aria-hidden="true"
          className="absolute -bottom-3 left-[31px] top-[60px] w-px bg-white/[0.09]"
        />
      )}
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full gap-3 rounded-[18px] p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#ff8fab]"
      >
        <ZoneOrb tone={post.who.tone} className="mt-0.5 size-10" />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span className="min-w-0 flex-1 truncate text-[15px] text-white/50">
              <b className="font-medium text-[#f4f2ee]">{post.mine ? 'You' : post.who.name}</b>
              {zoneName && (
                <>
                  {' in '}
                  <b className="font-medium text-[#f4f2ee]">{zoneName}</b>
                </>
              )}
            </span>
            <span className="shrink-0 text-[13px] text-white/45 tabular-nums">
              {saidAt(post.at)}
            </span>
            <span
              className={cn(
                'size-2 shrink-0 self-center rounded-full bg-[#b197fc] transition-[opacity,transform] duration-300',
                !post.unread && 'scale-0 opacity-0',
              )}
            >
              {post.unread && <span className="sr-only">New</span>}
            </span>
          </span>
          <span
            className={cn(
              'mt-0.5 whitespace-pre-line text-[15px] leading-snug [overflow-wrap:anywhere]',
              open ? 'block text-[#f4f2ee]' : 'line-clamp-2 text-white/65',
            )}
          >
            {post.text}
          </span>
          {!open && (post.replies > 0 || post.related > 0) && (
            <span className="mt-1.5 flex gap-3.5 text-[13px] text-white/45 tabular-nums">
              {post.replies > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <ReplyIcon className="size-3.5" />
                  {post.replies} {post.replies === 1 ? 'reply' : 'replies'}
                </span>
              )}
              {post.related > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <RelateIcon className="size-3.5" filled={post.iRelate} />
                  {post.related} {post.related === 1 ? 'relates' : 'relate'}
                </span>
              )}
            </span>
          )}
        </span>
      </button>
      {/* Grows from nothing to its own height; empty until opened. */}
      <div
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="min-h-0 overflow-hidden">
          {open && (
            <Thread
              post={post}
              member={member}
              onChange={onChange}
              onGone={onGone}
              onBlocked={onBlocked}
              onNotice={onNotice}
            />
          )}
        </div>
      </div>
    </li>
  );
}

function Thread({
  post,
  member,
  onChange,
  onGone,
  onBlocked,
  onNotice,
}: {
  post: MatchZonePost;
  member: boolean;
  onChange: (change: Partial<MatchZonePost>) => void;
  onGone: () => void;
  onBlocked: () => void;
  onNotice: (text: string) => void;
}) {
  const [replies, setReplies] = useState<MatchZoneReply[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  /* What is being reported: the post's id or a reply's. */
  const [reporting, setReporting] = useState<string | null>(null);
  const [relating, setRelating] = useState(false);
  const { id } = post;

  useEffect(() => {
    let live = true;
    matchApi
      .zoneReplies(id)
      .then((found) => {
        if (!live) return;
        setReplies(found);
        setFailed(false);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [id, round]);

  /* Someone replied while it is open. */
  useEffect(
    () =>
      onZoneNews((news) => {
        if (news.kind === 'reply' && news.postId === id) setRound((n) => n + 1);
      }),
    [id],
  );

  const reply = async (text: string) => {
    try {
      const added = await matchApi.replyInZone(id, text);
      setReplies((current) => [...(current ?? []), added]);
      onChange({ replies: post.replies + 1 });
      return true;
    } catch (error) {
      onNotice(said(error));
      return false;
    }
  };

  const relate = async () => {
    setRelating(true);
    try {
      onChange(await matchApi.relateInZone(id, !post.iRelate));
    } catch (error) {
      onNotice(said(error));
    } finally {
      setRelating(false);
    }
  };

  const remove = async (target: string) => {
    try {
      await matchApi.deleteZonePost(target);
      if (target === id) onGone();
      else {
        setReplies((current) => (current ?? []).filter((one) => one.id !== target));
        onChange({ replies: Math.max(0, post.replies - 1) });
      }
    } catch (error) {
      onNotice(said(error));
    }
  };

  const report = async (target: string, reason: string) => {
    try {
      await matchApi.reportZonePost(target, reason);
      setReporting(null);
      onNotice('Reported. You won’t see them in Zones or be matched with them.');
      if (target !== id) setRound((n) => n + 1);
      onBlocked();
    } catch (error) {
      onNotice(said(error));
    }
  };

  return (
    <div className="space-y-3 pb-3 pl-[64px] pr-3">
      <div className="-ml-3 flex flex-wrap items-center gap-1">
        {!post.mine && (
          <button
            type="button"
            aria-pressed={post.iRelate}
            disabled={relating || !member}
            onClick={() => void relate()}
            className={cn(
              ACTION,
              post.iRelate ? 'text-[#c9b6ff]' : 'text-white/60 hover:bg-white/[0.07]',
            )}
          >
            <RelateIcon filled={post.iRelate} />
            {post.iRelate ? 'You relate' : 'I relate'}
          </button>
        )}
        {post.related > 0 && (
          <span className="px-1 text-[13px] text-white/45 tabular-nums">
            {post.related} {post.related === 1 ? 'relates' : 'relate'}
          </span>
        )}
        <button
          type="button"
          onClick={() => (post.mine ? void remove(id) : setReporting(reporting === id ? null : id))}
          className={cn(ACTION, 'ml-auto text-white/45 hover:bg-white/[0.07]')}
        >
          {post.mine ? 'Delete' : 'Report'}
        </button>
      </div>
      {reporting === id && <Reasons onPick={(reason) => void report(id, reason)} />}

      {failed ? (
        <button
          type="button"
          onClick={() => setRound((n) => n + 1)}
          className="text-[14px] text-[#ff8fab] underline-offset-4 hover:underline"
        >
          Couldn’t load the replies. Try again
        </button>
      ) : replies === null ? (
        post.replies > 0 && <p className="text-[14px] text-white/45">Loading replies…</p>
      ) : (
        replies.length > 0 && (
          <ul className="space-y-3.5 rounded-[16px] bg-white/[0.06] p-3.5">
            {replies.map((one) => (
              <li key={one.id} className="flex gap-2.5">
                <ZoneOrb tone={one.who.tone} className="mt-0.5 size-6" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline gap-2 text-[13px]">
                    <b className="min-w-0 truncate font-medium">
                      {one.mine ? 'You' : one.who.name}
                    </b>
                    {one.author && <span className="shrink-0 text-[#c9b6ff]">wrote the post</span>}
                    <span className="shrink-0 text-white/40 tabular-nums">{saidAt(one.at)}</span>
                    <button
                      type="button"
                      onClick={() =>
                        one.mine
                          ? void remove(one.id)
                          : setReporting(reporting === one.id ? null : one.id)
                      }
                      className="ml-auto shrink-0 text-white/40 hover:text-white/75"
                    >
                      {one.mine ? 'Delete' : 'Report'}
                    </button>
                  </p>
                  <p className="mt-0.5 whitespace-pre-line text-[14px] leading-snug text-white/75 [overflow-wrap:anywhere]">
                    {one.text}
                  </p>
                  {reporting === one.id && (
                    <div className="mt-2">
                      <Reasons onPick={(reason) => void report(one.id, reason)} />
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )
      )}
      {member && <Composer placeholder="Say something back" action="Reply" onSend={reply} />}
    </div>
  );
}

function Reasons({ onPick }: { onPick: (reason: string) => void }) {
  return (
    <div role="group" aria-label="What’s wrong with it?" className="flex flex-wrap gap-1.5">
      {REPORT_REASONS.map(([reason, label]) => (
        <button
          key={reason}
          type="button"
          onClick={() => onPick(reason)}
          className="rounded-full bg-[#ff7a59]/[0.18] px-3 py-1.5 text-[13px] text-[#ffc9ba] transition-colors hover:bg-[#ff7a59]/[0.3]"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
