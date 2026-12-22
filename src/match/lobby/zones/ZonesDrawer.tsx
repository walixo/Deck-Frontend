import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { dayHeading } from '../../dateWords';
import {
  matchApi,
  onZoneNews,
  type MatchZone,
  type MatchZoneAlias,
  type MatchZonePost,
  type MatchZones,
} from '../../matchApi';
import { DrawerHeader } from '../DrawerHeader';
import { Composer } from './Composer';
import { ArrowUpIcon, CheckIcon, DoubleCheckIcon, PlusIcon } from './icons';
import { PostRow } from './PostRow';
import { said } from './said';
import { ZoneOrb } from './ZoneOrb';
import { ZonePicker } from './ZonePicker';

/**
 * Zones: small communities around things people have in common. One feed of
 * every zone you are in, or a zone at a time, newest first under each day.
 * New posts wait behind a pill rather than moving what you are reading, and a
 * zone can find you someone to talk to who is in it.
 */
const ALL = '';

export function ZonesDrawer({
  zones,
  open: matchOpen,
  opensAt,
  onZones,
  onFind,
  onBack,
  onNotice,
}: {
  zones: MatchZones;
  /** Calls can be made now. */
  open: boolean;
  /** When they next can, in words: "8pm". */
  opensAt: string;
  onZones: (change: MatchZones | ((current: MatchZones) => MatchZones)) => void;
  onFind: (zone: string) => void;
  onBack: () => void;
  onNotice: (text: string) => void;
}) {
  const joined = zones.zones.filter((zone) => zone.joined);
  const [picking, setPicking] = useState(joined.length === 0);
  const [tab, setTab] = useState(ALL);
  /* The picker and the feed are different pages: each opens at its top. */
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [picking]);
  const unread = joined.reduce((sum, zone) => sum + zone.unread, 0);
  /* Bumped to load the feed afresh: new posts taken in, or someone reported. */
  const [round, setRound] = useState(0);
  const refresh = useCallback(() => setRound((n) => n + 1), []);

  const setUnread = (change: (zone: MatchZone) => number) =>
    onZones((current) => ({
      ...current,
      zones: current.zones.map((zone) => ({ ...zone, unread: change(zone) })),
    }));

  const toggle = async (zone: MatchZone) => {
    try {
      onZones(await (zone.joined ? matchApi.leaveZone(zone.slug) : matchApi.joinZone(zone.slug)));
      if (zone.joined && tab === zone.slug) setTab(ALL);
    } catch (error) {
      onNotice(said(error));
    }
  };

  const markAllRead = async () => {
    try {
      await matchApi.readZones();
      setUnread(() => 0);
      refresh();
    } catch (error) {
      onNotice(said(error));
    }
  };

  if (picking) {
    return (
      <div className="space-y-6">
        <DrawerHeader title="Zones" onBack={joined.length ? () => setPicking(false) : onBack} />
        <ZonePicker zones={zones} onToggle={toggle} onDone={() => setPicking(false)} />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-baseline gap-2.5">
          <DrawerHeader title="Zones" onBack={onBack} />
          <span className="truncate text-[15px] text-white/50 tabular-nums" aria-live="polite">
            <span
              key={unread}
              className="inline-block animate-[match-tick_260ms_ease-out] motion-reduce:animate-none"
            >
              {unread}
            </span>{' '}
            unread
          </span>
        </span>
        <button
          type="button"
          disabled={!unread}
          onClick={() => void markAllRead()}
          className="inline-flex shrink-0 items-center gap-2 rounded-[12px] border border-white/10 px-3.5 py-2 text-[14px] font-medium transition-colors enabled:hover:bg-white/[0.07] disabled:border-transparent disabled:bg-white/[0.04] disabled:text-white/55"
        >
          {unread ? (
            <>
              <DoubleCheckIcon className="size-4 text-[#b197fc]" /> Mark all read
            </>
          ) : (
            <>
              <CheckIcon className="size-4 text-[#5dcaa5]" /> All caught up
            </>
          )}
        </button>
      </div>

      <Tabs zones={joined} tab={tab} onTab={setTab} onMore={() => setPicking(true)} />

      <Feed
        /* A tab is a fresh feed: nothing carries over. */
        key={tab}
        zone={joined.find((zone) => zone.slug === tab) ?? null}
        joined={joined}
        round={round}
        matchOpen={matchOpen}
        opensAt={opensAt}
        onRefresh={refresh}
        onRead={(slug) =>
          setUnread((zone) => (zone.slug === slug ? Math.max(0, zone.unread - 1) : zone.unread))
        }
        onFind={onFind}
        onNotice={onNotice}
      />
    </div>
  );
}

/** The tab bar: a dark thumb slides to whichever is chosen. */
function Tabs({
  zones,
  tab,
  onTab,
  onMore,
}: {
  zones: MatchZone[];
  tab: string;
  onTab: (tab: string) => void;
  onMore: () => void;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const layout = zones.map((zone) => `${zone.slug}:${zone.unread}`).join();

  /* Measured, since tabs are as wide as their words; written straight to the
     thumb so it is in place before anything is painted. */
  useLayoutEffect(() => {
    const place = () => {
      const chosen = bar.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!chosen || !thumb.current) return;
      thumb.current.style.width = `${chosen.offsetWidth}px`;
      thumb.current.style.transform = `translateX(${chosen.offsetLeft}px)`;
    };
    place();
    /* Fonts arriving change the widths. */
    void document.fonts?.ready.then(place);
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [tab, layout]);

  return (
    <div className="-mx-5 mt-5 overflow-x-auto border-b border-white/[0.08] px-5 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div
        ref={bar}
        role="group"
        aria-label="Which zone"
        className="relative isolate flex w-max items-center rounded-[14px] bg-white/[0.08] p-1"
      >
        <span
          ref={thumb}
          aria-hidden="true"
          className="absolute inset-y-1 left-0 -z-10 rounded-[10px] bg-[#0b0a09]/75 shadow-[0_1px_3px_rgb(0_0_0_/_0.4)] transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        />
        {[{ slug: ALL, name: 'All', unread: 0 }, ...zones].map((zone) => (
          <button
            key={zone.slug}
            type="button"
            aria-pressed={zone.slug === tab}
            onClick={(event) => {
              onTab(zone.slug);
              /* Only the strip moves: scrollIntoView would drag the page sideways too. */
              const chosen = event.currentTarget;
              const strip = bar.current?.parentElement;
              strip?.scrollTo({
                left: chosen.offsetLeft - (strip.clientWidth - chosen.offsetWidth) / 2,
                behavior: 'smooth',
              });
            }}
            className={cn(
              'whitespace-nowrap rounded-[10px] px-3.5 py-2 text-[14px] outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[#ff8fab]',
              zone.slug === tab ? 'text-white' : 'text-white/55 hover:text-white/80',
            )}
          >
            {zone.name}
            {zone.unread > 0 && (
              <span className="ml-1.5 text-[#c9b6ff] tabular-nums">{zone.unread}</span>
            )}
          </button>
        ))}
        <button
          type="button"
          aria-label="Choose zones"
          onClick={onMore}
          className="grid size-9 place-items-center rounded-[10px] text-white/55 outline-none transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-[#ff8fab]"
        >
          <PlusIcon />
        </button>
      </div>
    </div>
  );
}

function Feed({
  zone,
  joined,
  round,
  matchOpen,
  opensAt,
  onRefresh,
  onRead,
  onFind,
  onNotice,
}: {
  /** One zone, or null for all of them. */
  zone: MatchZone | null;
  joined: MatchZone[];
  round: number;
  matchOpen: boolean;
  opensAt: string;
  onRefresh: () => void;
  /** One of this zone's posts was opened for the first time. */
  onRead: (zone: string) => void;
  onFind: (zone: string) => void;
  onNotice: (text: string) => void;
}) {
  const slug = zone?.slug;
  const [posts, setPosts] = useState<MatchZonePost[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [more, setMore] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);
  /* Who has posted since this was loaded, one entry a post. */
  const [fresh, setFresh] = useState<{ postId: string; who: MatchZoneAlias }[]>([]);

  useEffect(() => {
    let live = true;
    matchApi
      .zoneFeed(slug)
      .then((page) => {
        if (!live) return;
        setPosts(page.posts);
        setNext(page.next);
        setFailed(false);
        /* Only what this page holds: a post may land while it is on its way. */
        const here = new Set(page.posts.map((post) => post.id));
        setFresh((current) => current.filter((one) => !here.has(one.postId)));
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [slug, round]);

  useEffect(
    () =>
      onZoneNews((news) => {
        if (slug && news.zone !== slug) return;
        if (news.kind === 'post') {
          setFresh((current) => [...current, { postId: news.postId, who: news.who }]);
        } else {
          setPosts(
            (current) =>
              current &&
              current.map((post) =>
                post.id === news.postId ? { ...post, replies: post.replies + 1 } : post,
              ),
          );
        }
      }),
    [slug],
  );

  const change = (id: string, part: Partial<MatchZonePost>) =>
    setPosts(
      (current) => current && current.map((post) => (post.id === id ? { ...post, ...part } : post)),
    );

  const toggle = (post: MatchZonePost) => {
    setOpened(opened === post.id ? null : post.id);
    if (!post.unread) return;
    change(post.id, { unread: false });
    onRead(post.zone);
    void matchApi.readZonePost(post.id).catch(() => undefined);
  };

  const send = async (text: string, picked: string | undefined) => {
    try {
      const post = await matchApi.postInZone(slug ?? picked ?? '', text);
      setPosts((current) => [post, ...(current ?? [])]);
      return true;
    } catch (error) {
      onNotice(said(error));
      return false;
    }
  };

  const older = async () => {
    if (!next) return;
    setMore(true);
    try {
      const page = await matchApi.zoneFeed(slug, next);
      setPosts((current) => [...(current ?? []), ...page.posts]);
      setNext(page.next);
    } catch (error) {
      onNotice(said(error));
    } finally {
      setMore(false);
    }
  };

  /* Posts under the day they were written, newest day first. */
  const days: { key: string; name: string; date: string; posts: MatchZonePost[] }[] = [];
  for (const post of posts ?? []) {
    const heading = dayHeading(post.at);
    const last = days[days.length - 1];
    if (last?.key === heading.key) last.posts.push(post);
    else days.push({ ...heading, posts: [post] });
  }
  const names = new Map(joined.map((one) => [one.slug, one.name]));
  /* The last few people to post, newest first, each once. */
  const faces = [...new Map([...fresh].reverse().map((one) => [one.who.name, one.who])).values()];

  return (
    <div className="animate-[match-feed_320ms_ease-out] pt-5 motion-reduce:animate-none">
      {zone && (
        <div className="mb-4 flex items-center justify-between gap-4 rounded-[20px] bg-white/[0.06] p-4">
          <div className="min-w-0">
            <p className="text-[15px] leading-snug text-white/75">{zone.line}</p>
            {zone.members !== null && (
              <p className="mt-0.5 text-[13px] text-white/45 tabular-nums">
                {zone.members.toLocaleString()} people
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={!matchOpen}
            onClick={() => onFind(zone.slug)}
            className="shrink-0 rounded-full bg-white px-4 py-2.5 text-[14px] font-semibold text-[#201e23] transition-[transform,opacity] active:scale-[0.96] disabled:bg-white/10 disabled:text-white/60"
          >
            {matchOpen ? 'Find someone here' : `Calls open ${opensAt}`}
          </button>
        </div>
      )}

      <Composer
        placeholder={zone ? `Say something in ${zone.name}` : 'What’s on your mind?'}
        action="Post"
        zones={zone ? [] : joined}
        onSend={send}
      />

      {fresh.length > 0 && (
        <div className="sticky top-3 z-10 mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => {
              onRefresh();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex animate-[match-toast_260ms_cubic-bezier(0.2,0.9,0.3,1.2)] items-center gap-2.5 rounded-full bg-[#b197fc] py-2 pl-2 pr-4 text-[14px] font-medium text-[#1b1330] shadow-[0_10px_30px_rgb(0_0_0_/_0.4)] transition-[filter] hover:brightness-110"
          >
            <span className="flex -space-x-2">
              {faces.slice(0, 2).map((who) => (
                <ZoneOrb key={who.name} tone={who.tone} className="size-6 ring-2 ring-[#b197fc]" />
              ))}
            </span>
            {fresh.length} new {fresh.length === 1 ? 'post' : 'posts'}
            <ArrowUpIcon className="size-3.5" />
          </button>
        </div>
      )}

      {failed && !posts ? (
        <p className="py-14 text-center text-[15px] text-white/60">
          Couldn’t load the posts.{' '}
          <button type="button" onClick={onRefresh} className="text-[#ff8fab] underline">
            Try again
          </button>
        </p>
      ) : !posts ? (
        <Skeleton />
      ) : posts.length === 0 ? (
        <p className="mx-auto max-w-[17rem] py-14 text-center text-[15px] leading-relaxed text-white/55">
          Nobody has said anything yet. Go first — even a small thing works.
        </p>
      ) : (
        days.map((day) => (
          <section key={day.key} className="mt-6">
            <h3 className="px-3 text-[13px] text-white/45">
              <b className="font-medium text-white/80">{day.name}</b>
              <span className="ml-2">{day.date}</span>
            </h3>
            <ul className="mt-1.5 space-y-0.5">
              {day.posts.map((post, index) => (
                <PostRow
                  key={post.id}
                  post={post}
                  zoneName={zone ? null : (names.get(post.zone) ?? null)}
                  member={names.has(post.zone)}
                  open={opened === post.id}
                  threaded={index < day.posts.length - 1}
                  onToggle={() => toggle(post)}
                  onChange={(part) => change(post.id, part)}
                  onGone={() =>
                    setPosts((current) => current && current.filter((one) => one.id !== post.id))
                  }
                  onBlocked={onRefresh}
                  onNotice={onNotice}
                />
              ))}
            </ul>
          </section>
        ))
      )}
      {posts && next && (
        <div className="mt-5 text-center">
          <button
            type="button"
            disabled={more}
            onClick={() => void older()}
            className="rounded-full bg-white/[0.07] px-5 py-2.5 text-[14px] font-medium text-white/80 transition-colors hover:bg-white/[0.12] disabled:opacity-50"
          >
            {more ? 'Loading…' : 'Show older posts'}
          </button>
        </div>
      )}
      <p className="mt-9 text-center text-[13px] leading-relaxed text-white/45">
        You go by a made-up name here. Nobody sees your handle.
      </p>
    </div>
  );
}

function Skeleton() {
  return (
    <div aria-label="Loading posts" className="mt-8 space-y-6 px-3">
      {[72, 54, 64].map((width) => (
        <div key={width} className="flex animate-pulse gap-3">
          <span className="size-10 rounded-full bg-white/[0.08]" />
          <span className="flex-1 space-y-2 pt-1">
            <span className="block h-3.5 w-32 rounded-full bg-white/[0.08]" />
            <span
              className="block h-3.5 rounded-full bg-white/[0.05]"
              style={{ width: `${width}%` }}
            />
          </span>
        </div>
      ))}
    </div>
  );
}
