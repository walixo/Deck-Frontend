import { api, apiUrl, getStoredToken, request } from '@/lib/api';
import type { CallQuality } from './voiceCall';

/**
 * Match's line to Deck: plain calls for what a person does, and one live
 * stream for everything Deck tells them — counts, their place in line, a
 * match, the other browser's call set-up, the clock, a reveal.
 *
 * The stream is read with `fetch` (it needs the token in a header) and
 * reconnects by itself, backing off a little each time; the server gives a
 * dropped line ten seconds to come back before taking someone out of their
 * line or call, and the first event on a new line is a full `hello`.
 */

export type Gender = 'male' | 'female';

/**
 * Where two people carry on after a call, without the @: X, Instagram, and
 * their Match handle — the one that keeps them on Match, to call back.
 */
export interface MatchHandles {
  x: string;
  instagram: string;
  handle: string;
}

/**
 * A call back ringing, as this person sees it: someone calling them (`in`),
 * or them calling someone (`out`). `handle` is the other person's.
 */
export interface MatchRing {
  ringId: string;
  direction: 'in' | 'out';
  handle: string;
  verified: boolean;
  leftMs: number;
}

export type MatchRingEnd = 'answered' | 'declined' | 'cancelled' | 'missed';

export type MatchDateKind = 'coffee' | 'food' | 'drinks' | 'walk' | 'activity';

/** A day (YYYY-MM-DD), a time (HH:MM) and a kind of place, all Lagos time; the place is optional. */
export interface MatchDatePlan {
  day: string;
  time: string;
  kind: MatchDateKind;
  place: string;
}

/**
 * An in-person date two people both wanted after a call. While `planning`,
 * the plan on the table (if any) waits for whoever didn't propose it.
 */
export interface MatchDate {
  id: string;
  callId: string;
  status: 'planning' | 'set' | 'cancelled';
  /** Their Match handle, or empty if they haven't chosen one. */
  them: { handle: string; verified: boolean };
  plan: (MatchDatePlan & { mine: boolean }) | null;
  cancelledByMe: boolean | null;
  createdAt: string;
}

export interface MatchProfile extends MatchHandles {
  gender: Gender;
  bannedUntil: string | null;
  /** Asked staff to switch section; waiting on them. */
  sectionRequested: boolean;
  /** This account gets "someone's free" pings on some device. */
  pings: boolean;
  /** Prepaid Match credit, kobo. */
  creditMinor: number;
  /** Match+ runs until then; null when not a member. */
  plusUntil: string | null;
  verified: boolean;
  /** How they pay for time past the free minutes. */
  billing: MatchBilling;
  /** ISO country code they chose; empty until asked. */
  country: string;
  /** Their age now; null on profiles made before it was asked. */
  age: number | null;
  /** Free text; empty on profiles made before it was asked. */
  city: string;
  /** One line about themselves, up to 160 characters. */
  bio: string;
  streak: MatchStreak;
  emailAlerts: MatchEmailAlerts;
  /** A changed privacy policy to tell them about, by version; null once they closed the notice. */
  policyNotice?: string | null;
}

/** Which emails they get: date updates, missed call backs, "Match opens tonight". */
export interface MatchEmailAlerts {
  dates: boolean;
  calls: boolean;
  nightly: boolean;
}

/** What the lobby can change on a profile, a piece at a time. */
export interface MatchSettingChange {
  billing?: MatchBilling;
  country?: string;
  age?: number;
  city?: string;
  bio?: string;
  emailAlerts?: Partial<MatchEmailAlerts>;
  policySeen?: string;
}

/** Age, city and bio: asked at setup, changeable from the You drawer. */
export interface MatchAbout {
  age: string;
  city: string;
  bio: string;
}

/** The longest bio the server keeps. */
export const BIO_MAX = 160;

/** Evenings in a row with at least one call that connected. */
export interface MatchStreak {
  /** The current run; 0 once it has lapsed. */
  count: number;
  best: number;
  /** This evening already counts. */
  tonight: boolean;
  /** Still alive, but needs a call this evening to carry on. */
  atRisk: boolean;
}

/** One evening in numbers: tonight's, or the last one's while Match is closed. */
export interface MatchRecap {
  day: string;
  calls: number;
  minutes: number;
  swapped: number;
  again: number;
  streak: MatchStreak;
}

/** Someone's invite code, and what their invites have brought them. */
export interface MatchInvite {
  code: string;
  link: string;
  /** Free credit each side gets, kobo; 0 when the bonus is off. */
  bonusMinor: number;
  cap: number;
  joined: number;
  talked: number;
  earnedMinor: number;
  /** They came through an invite and get their bonus after their first call. */
  owed: boolean;
}

export type MatchBilling = 'second' | 'minute';

/** One side's view of a call's clock, from the server. */
export interface MatchTime {
  /** The one free extra minute has been added (by either person). */
  freeAdded: boolean;
  /** When the free time runs out, on the server's clock. */
  freeEndsAt: number | null;
  paying: { you: boolean; them: boolean };
  /** This person's billing, while they pay. */
  mode: MatchBilling | null;
  /** What this person has spent on this call's extra time, kobo. */
  spentMinor: number;
}

/** One evening's sponsor and/or paid theme, set by Deck. */
export interface MatchNight {
  day: string;
  sponsor: { name: string; line: string; url: string } | null;
  theme: { title: string; blurb: string; entryMinor: number } | null;
}

export type MatchGift = 'rose' | 'drink';

export interface MatchWallet {
  creditMinor: number;
  currency: string;
  plusUntil: string | null;
  verified: boolean;
  verification: {
    status: 'draft' | 'pending' | 'approved' | 'declined';
    prompt: string;
    note: string;
  } | null;
  tonight: (MatchNight & { entered: boolean }) | null;
  prices: {
    minute: number;
    /** Paid time per second, kobo. */
    second: number;
    gift: Record<MatchGift, number>;
    badge: number;
    plus: number;
    plusDays: number;
  };
  packs: number[];
  /** False only where payments are switched off. */
  payments: boolean;
  ledger: { kind: string; amountMinor: number; note: string; at: string }[];
}

/** An AI companion, and what they remember about this person. */
export interface MatchCompanion {
  id: string;
  name: string;
  about: string;
  /** Short lines kept between calls; empty before the first. */
  notes: string;
  calls: number;
}
export interface MatchCompanions {
  /** What a second costs, kobo. */
  secondMinor: number;
  /** Empty where AI calls are off. */
  companions: MatchCompanion[];
}

/** One line in the bell. */
export interface MatchNotice {
  id: string;
  kind: 'date' | 'missed' | 'gift' | 'reply' | 'invite';
  title: string;
  body: string;
  at: string;
  unread: boolean;
}
export interface MatchNotices {
  /** How many they haven't seen. */
  unread: number;
  /** The latest, newest first. */
  notices: MatchNotice[];
}

export type MatchSpendPeriod = 'month' | 'last' | 'week';
export type MatchSpendGroup = 'calls' | 'companion' | 'gifts' | 'plus' | 'nights';

/** Where their credit went over a period, for the Wallet's usage card. Kobo throughout. */
export interface MatchSpending {
  period: MatchSpendPeriod;
  spentMinor: number;
  creditMinor: number;
  groups: { group: MatchSpendGroup; minor: number }[];
  /** One per night of the period, oldest first; `future` for nights still to come. */
  nights: { day: string; minor: number; future: boolean }[];
  /** Over the nights something was spent. */
  avgMinor: number;
  calls: number;
  matches: number;
  streak: number;
  /** Days of Match+ left, rounded up; null when not a member. */
  plusDaysLeft: number | null;
}

/** A gift card on sale: credit, or days of Match+. */
export interface MatchGiftCardProduct {
  id: string;
  kind: 'credit' | 'plus';
  valueMinor: number;
  plusDays: number;
  priceMinor: number;
  label: string;
}

/** A gift card someone bought; the code and link only once it is paid for. */
export interface MatchGiftCard {
  reference: string;
  product: string;
  kind: 'credit' | 'plus';
  label: string;
  valueMinor: number;
  plusDays: number;
  priceMinor: number;
  status: 'pending' | 'active' | 'redeemed' | 'failed' | 'void';
  toName: string;
  fromName: string;
  message: string;
  code: string | null;
  link: string | null;
  expiresAt: string | null;
  redeemedAt: string | null;
  test: boolean;
  createdAt: string;
}

export interface MatchGiftCards {
  products: MatchGiftCardProduct[];
  months: number;
  payments: boolean;
  cards: MatchGiftCard[];
}

/** Another brand's gift card on sale (Chowdeck, Jumia…), priced in naira. */
export interface MatchBrandProduct {
  productId: number;
  brand: string;
  name: string;
  logoUrl: string;
  /** The card's own currency. */
  currency: string;
  redeemInstruction: string;
  amounts: { face: number; priceMinor: number }[];
}

/** A brand card bought; the code once Reloadly has issued it. */
export interface MatchBrandOrder {
  reference: string;
  brand: string;
  productName: string;
  logoUrl: string;
  faceValue: number;
  faceCurrency: string;
  priceMinor: number;
  toName: string;
  status: 'paid' | 'fulfilled' | 'stuck' | 'refunded';
  code: { cardNumber: string; pinCode: string; redemptionUrl: string } | null;
  redeemInstruction: string;
  test: boolean;
  createdAt: string;
}

export interface MatchBrandCards {
  available: boolean;
  products: MatchBrandProduct[];
  orders: MatchBrandOrder[];
}

/** Someone you swapped usernames with. */
export interface MatchMatch {
  callId: string;
  handles: MatchHandles;
  verified: boolean;
  gifts: { gift: MatchGift; mine: boolean }[];
  at: string;
  /** The zone you shared on that call, by name. */
  zone?: string | null;
  talkedSeconds?: number | null;
}

export interface MatchHours {
  open: boolean;
  /** While open, when tonight opened; while closed, when it next opens (epoch ms). */
  opensAt: number;
  closesAt: number;
}

/**
 * What Match tells everyone: the hours, whether anyone is on each side, and
 * the numbers only once there are enough of them (`live`, else null).
 */
export interface Online {
  hours: MatchHours;
  live: { total: number; male: number; female: number } | null;
  available: Record<Gender, boolean>;
  /** The Web Push key, when pings are switched on server-side. */
  pushKey: string | null;
  /** The Match+ hour after closing: members only. */
  late: { open: boolean; closesAt: number };
  /** Tonight's sponsor and theme, if Deck set any. */
  tonight: MatchNight | null;
}

/** A community inside Match, and where this person stands in it. */
export interface MatchZone {
  slug: string;
  name: string;
  line: string;
  /** How many people are in it; null until there are enough to say. */
  members: number | null;
  joined: boolean;
  /** New posts since they last looked; 0 in zones they aren't in. */
  unread: number;
}

export interface MatchZones {
  /** The most zones one person can be in. */
  max: number;
  zones: MatchZone[];
}

/** The made-up name and orb someone goes by in one zone. */
export interface MatchZoneAlias {
  name: string;
  tone: number;
}

export interface MatchZonePost {
  id: string;
  zone: string;
  who: MatchZoneAlias;
  mine: boolean;
  text: string;
  replies: number;
  related: number;
  iRelate: boolean;
  unread: boolean;
  at: string;
}

export interface MatchZoneReply {
  id: string;
  who: MatchZoneAlias;
  mine: boolean;
  /** Written by whoever wrote the post. */
  author: boolean;
  text: string;
  at: string;
}

/** Something was just said in one of this person's zones. */
export interface MatchZoneNews {
  kind: 'post' | 'reply';
  zone: string;
  postId: string;
  who: MatchZoneAlias;
  /** A reply to something they wrote. */
  toYou?: boolean;
}

/** The longest post or reply the server keeps. */
export const ZONE_POST_MAX = 280;

/* News from the live line, for whichever zone screen is open. */
const zoneListeners = new Set<(news: MatchZoneNews) => void>();
export function onZoneNews(listener: (news: MatchZoneNews) => void): () => void {
  zoneListeners.add(listener);
  return () => {
    zoneListeners.delete(listener);
  };
}
export function sayZoneNews(news: MatchZoneNews): void {
  for (const listener of zoneListeners) listener(news);
}

export type MatchEvent =
  | 'hello'
  | 'online'
  | 'queue'
  | 'matched'
  | 'signal'
  | 'started'
  | 'time'
  | 'ended'
  | 'revealed'
  | 'closed'
  | 'gift'
  | 'banned'
  | 'prompt'
  | 'again'
  | 'invite'
  | 'ring'
  | 'ring-ended'
  | 'date'
  | 'zone'
  /** Something new for the bell. */
  | 'notice';

export const matchApi = {
  notices: () => request<MatchNotices>('get', '/match/notices'),
  /** Seen up to the newest one shown, so one that lands meanwhile stays new. */
  seeNotices: (until: string) =>
    request<{ seen: boolean }>('post', '/match/notices/seen', { until }),
  companions: () => request<MatchCompanions>('get', '/match/companions'),
  /** A one-use pass for the call's WebSocket, good for half a minute. */
  callCompanion: (id: string) =>
    /* `url` is the call's own address; missing or null means the page's. */
    request<{ ticket: string; url?: string | null }>('post', `/match/companions/${id}/calls`),
  forgetCompanion: (id: string) =>
    request<{ cleared: boolean }>('delete', `/match/companions/${id}/memory`),
  online: () => request<Online>('get', '/match/online'),
  me: () => request<MatchProfile | null>('get', '/match/me'),
  create: (
    input: Omit<MatchHandles, 'handle'> & {
      /** Only when chosen: an empty handle isn't one. */
      handle?: string;
      gender: Gender;
      adult: true;
      country?: string;
      age: number;
      city: string;
      bio: string;
      /** Zones to start in, by slug. */
      zones?: string[];
      invite?: string;
    },
  ) => request<MatchProfile>('post', '/match/me', input),
  /** Saves usernames; the Match handle only when it changed, since changing it is rationed. */
  setHandles: (handles: Partial<MatchHandles>) =>
    request<MatchProfile>('patch', '/match/me', handles),
  matches: () => request<MatchMatch[]>('get', '/match/matches'),
  /** Calls back someone from Your matches, by the call where you swapped. */
  ring: (callId: string) =>
    request<{ ringId: string; away: boolean }>('post', `/match/matches/${callId}/ring`),
  answer: (ringId: string) => request<{ answered: true }>('post', `/match/rings/${ringId}/answer`),
  decline: (ringId: string) => request('post', `/match/rings/${ringId}/decline`),
  hangUpRing: (ringId: string) => request('delete', `/match/rings/${ringId}`),
  /** "Go on a date" after a full call — mutual only if they tapped it too. */
  wantDate: (callId: string) => request<{ mutual: boolean }>('post', `/match/calls/${callId}/date`),
  dates: () => request<MatchDate[]>('get', '/match/dates'),
  planDate: (dateId: string, plan: MatchDatePlan) =>
    request<MatchDate>('post', `/match/dates/${dateId}/plan`, plan),
  acceptDate: (dateId: string) => request<MatchDate>('post', `/match/dates/${dateId}/accept`),
  cancelDate: (dateId: string) => request<MatchDate>('post', `/match/dates/${dateId}/cancel`),
  /** Joins the line; with a zone, someone from it is looked for first. */
  queue: (zone?: string) =>
    request<{ position: number }>('post', '/match/queue', zone ? { zone } : {}),
  zones: () => request<MatchZones>('get', '/match/zones'),
  joinZone: (zone: string) => request<MatchZones>('post', `/match/zones/${zone}/join`),
  leaveZone: (zone: string) => request<MatchZones>('delete', `/match/zones/${zone}/join`),
  /** Newest first; every joined zone without `zone`, older than `before` with it. */
  zoneFeed: (zone?: string, before?: string) =>
    request<{ posts: MatchZonePost[]; next: string | null }>(
      'get',
      '/match/zones/feed',
      undefined,
      { zone, before },
    ),
  postInZone: (zone: string, text: string) =>
    request<MatchZonePost>('post', `/match/zones/${zone}/posts`, { text }),
  zoneReplies: (postId: string) =>
    request<MatchZoneReply[]>('get', `/match/zones/posts/${postId}/replies`),
  replyInZone: (postId: string, text: string) =>
    request<MatchZoneReply>('post', `/match/zones/posts/${postId}/replies`, { text }),
  relateInZone: (postId: string, on: boolean) =>
    request<{ related: number; iRelate: boolean }>(
      on ? 'post' : 'delete',
      `/match/zones/posts/${postId}/relate`,
    ),
  readZonePost: (postId: string) => request('post', `/match/zones/posts/${postId}/read`),
  readZones: () => request('post', '/match/zones/read', {}),
  deleteZonePost: (postId: string) => request('delete', `/match/zones/posts/${postId}`),
  reportZonePost: (postId: string, reason: string) =>
    request('post', `/match/zones/posts/${postId}/report`, { reason }),
  unqueue: () => request<{ left: boolean }>('delete', '/match/queue'),
  signal: (callId: string, data: Record<string, unknown>) =>
    request('post', `/match/calls/${callId}/signal`, { data }),
  /** The STUN and TURN servers to call with; asked for just before joining the line. */
  ice: () => request<{ iceServers: RTCIceServer[]; relay: boolean }>('get', '/match/ice'),
  quality: (callId: string, quality: CallQuality) =>
    request('post', `/match/calls/${callId}/quality`, quality),
  connected: (callId: string, route: 'direct' | 'relay') =>
    request('post', `/match/calls/${callId}/connected`, { route }),
  leave: (callId: string) => request('post', `/match/calls/${callId}/leave`),
  /** Another icebreaker, for both; a few per call. */
  nextPrompt: (callId: string) =>
    request<{ prompt: string }>('post', `/match/calls/${callId}/prompt`),
  /** "I'd talk to them again" — mutual only if they said it too. */
  again: (callId: string) => request<{ mutual: boolean }>('post', `/match/calls/${callId}/again`),
  invite: () => request<MatchInvite>('get', '/match/invite'),
  recap: () => request<MatchRecap>('get', '/match/recap'),
  share: (callId: string) => request<{ revealed: boolean }>('post', `/match/calls/${callId}/share`),
  report: (callId: string, reason: string) =>
    request('post', `/match/calls/${callId}/report`, { reason }),
  /** The free extra minute, for both: either person's tap adds it. */
  extend: (callId: string) => request<{ added: boolean }>('post', `/match/calls/${callId}/extend`),
  /** Pay to keep the call going for both once the free time is up. */
  keepTalking: (callId: string) =>
    request<{ paying: boolean }>('post', `/match/calls/${callId}/pay`),
  stopPaying: (callId: string) =>
    request<{ paying: boolean }>('delete', `/match/calls/${callId}/pay`),
  updateMe: (change: Partial<MatchHandles> & MatchSettingChange) =>
    request<MatchProfile>('patch', '/match/me', change),
  gift: (callId: string, gift: MatchGift) =>
    request<{ gift: MatchGift; creditMinor: number }>('post', `/match/calls/${callId}/gift`, {
      gift,
    }),
  wallet: () => request<MatchWallet>('get', '/match/wallet'),
  spending: (period: MatchSpendPeriod) =>
    request<MatchSpending>('get', `/match/wallet/spending?period=${period}`),
  topup: (amountMinor: number) =>
    request<{
      reference: string;
      status: string;
      checkoutUrl?: string;
      test?: boolean;
      creditMinor?: number;
    }>('post', '/match/wallet/topups', { amountMinor }),
  verifyTopup: (reference: string) =>
    request<{ status: 'pending' | 'paid' | 'failed'; amountMinor: number; creditMinor: number }>(
      'post',
      `/match/wallet/topups/${encodeURIComponent(reference)}/verify`,
    ),
  buyPlus: () => request<{ plusUntil: string; creditMinor: number }>('post', '/match/plus'),
  joinNight: () => request<{ entered: boolean; creditMinor: number }>('post', '/match/night/entry'),
  startVerification: () => request<{ prompt: string }>('post', '/match/verification/start'),
  submitVerification: (photo: string) =>
    request<{ status: string; creditMinor: number }>('post', '/match/verification', { photo }),
  giftCards: () => request<MatchGiftCards>('get', '/match/giftcards'),
  buyGiftCard: (input: { product: string; toName: string; fromName: string; message: string }) =>
    request<{ checkoutUrl?: string; card?: MatchGiftCard }>('post', '/match/giftcards', input),
  verifyGiftCard: (reference: string) =>
    request<{ card: MatchGiftCard }>(
      'post',
      `/match/giftcards/${encodeURIComponent(reference)}/verify`,
    ),
  redeemGiftCard: (code: string) =>
    request<{
      label: string;
      kind: 'credit' | 'plus';
      fromName: string;
      message: string;
      creditMinor: number;
      plusUntil: string | null;
    }>('post', '/match/giftcards/redeem', { code }),
  brandCards: () => request<MatchBrandCards>('get', '/match/brand-cards'),
  buyBrandCard: (input: { productId: number; faceValue: number; toName: string }) =>
    request<{ checkoutUrl?: string; order?: MatchBrandOrder }>('post', '/match/brand-cards', input),
  verifyBrandCard: (reference: string) =>
    request<{ order: MatchBrandOrder }>(
      'post',
      `/match/brand-cards/${encodeURIComponent(reference)}/verify`,
    ),
  requestSection: (note: string) =>
    request<MatchProfile>('post', '/match/me/section-request', { note }),
  subscribe: (subscription: PushSubscriptionJSON) =>
    request<{ pings: boolean }>('post', '/match/push', subscription),
  unsubscribe: (endpoint?: string) =>
    request<{ pings: boolean }>('delete', '/match/push', endpoint ? { endpoint } : {}),
};

/**
 * Where "Continue with Google" goes. The flow starts on Deck's main site,
 * because that is where Google returns and where the flow's cookie lives; it
 * comes back here with `return`.
 */
export function googleSignInUrl(): string {
  const main = window.location.origin.replace('//match.', '//');
  const base = (api.defaults.baseURL ?? '/api').replace(/^\//, `${main}/`);
  return `${base}/auth/oauth/google/start?return=${encodeURIComponent(window.location.origin)}`;
}

export class MatchLine {
  private controller: AbortController | null = null;
  private stopped = false;
  private attempt = 0;

  constructor(
    private readonly onEvent: (event: MatchEvent, data: unknown) => void,
    /** The stream was refused (signed out, not set up, paused): stop trying. */
    private readonly onRefused: (status: number) => void,
  ) {}

  start() {
    this.stopped = false;
    void this.run();
  }

  stop() {
    this.stopped = true;
    this.controller?.abort();
  }

  private async run(): Promise<void> {
    while (!this.stopped) {
      const controller = new AbortController();
      this.controller = controller;
      try {
        const token = getStoredToken();
        const response = await fetch(apiUrl('/match/stream'), {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          signal: controller.signal,
        });
        if (response.status >= 400 && response.status < 500) {
          this.stopped = true;
          this.onRefused(response.status);
          return;
        }
        if (!response.ok || !response.body) throw new Error(`Stream answered ${response.status}`);
        this.attempt = 0;
        await this.read(response.body);
      } catch {
        if (this.stopped) return;
      }
      if (this.stopped) return;
      /* 0.5s, 1s, 2s, then every 4s — inside the server's ten-second grace. */
      const wait = Math.min(4000, 500 * 2 ** this.attempt);
      this.attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }

  private async read(body: ReadableStream<Uint8Array>) {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return;
      buffer += decoder.decode(value, { stream: true });
      let boundary = buffer.indexOf('\n\n');
      while (boundary >= 0) {
        const chunk = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        boundary = buffer.indexOf('\n\n');
        const event = /^event: (.*)$/m.exec(chunk)?.[1] as MatchEvent | undefined;
        const raw = /^data: (.*)$/m.exec(chunk)?.[1];
        if (!event || raw === undefined) continue;
        try {
          this.onEvent(event, JSON.parse(raw));
        } catch {
          /* A malformed event is skipped, not fatal. */
        }
      }
    }
  }
}
