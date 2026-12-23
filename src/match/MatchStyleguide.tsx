import { useRef, useState, type ReactNode } from 'react';
import { MorphShape } from '@/components/deckgames/MorphShape';
import { cn } from '@/lib/utils';
import { AgeSlider, BigCheck, SlideToCall, Switch, ZoneChips } from './controls';
import { DateButton, DatesSection } from './dates';
import { lagosDay } from './dateWords';
import { LobbyTiles, QuickTiles } from './lobby/LobbyTiles';
import { MatchList } from './lobby/MatchList';
import { ZoneOrb } from './lobby/zones/ZoneOrb';
import type { MatchDate, MatchNotice, MatchMatch, MatchWallet, MatchZones } from './matchApi';
import { CARD, CHIP, EYEBROW, FIELD, LABEL, LINK, LOVE, PRIMARY, QUIET, SOFT } from './styles';
import { NoticeList } from './NoticeBell';
import { TwoOrbs } from './TwoOrbs';
import { VoiceOrb } from './VoiceOrb';

/**
 * Match's look on one page, at match.onedeck.africa/styleguide. Everything here
 * is the real component with made-up people in it, so it can't fall behind the
 * product. Not linked from anywhere: a workbench, like Deck's own.
 */

const COLOURS: { group: string; colours: { hex: string; name: string; use: string }[] }[] = [
  {
    group: 'Ground and ink',
    colours: [
      { hex: '#0b0a09', name: 'Night', use: 'The page' },
      { hex: '#18141a', name: 'Sheet', use: 'Pop-up sheets' },
      { hex: '#f4f2ee', name: 'Paper', use: 'Text on dark' },
      { hex: '#ffffff', name: 'White', use: 'Wallet, thumbs, a tile you’re on' },
      { hex: '#201e23', name: 'Ink', use: 'Text on white' },
    ],
  },
  {
    group: 'Love',
    colours: [
      { hex: '#ff5c8a', name: 'Pink', use: 'Gradient start, chosen chips' },
      { hex: '#ff7a8f', name: 'Coral pink', use: 'Gradient middle' },
      { hex: '#b77cff', name: 'Violet', use: 'Gradient end' },
      { hex: '#ff8fab', name: 'Soft pink', use: 'Eyebrows, links, focus rings' },
    ],
  },
  {
    group: 'Signals',
    colours: [
      { hex: '#5dcaa5', name: 'Green', use: 'Live, calling, a date that’s set' },
      { hex: '#ff7a59', name: 'Ember', use: 'End call' },
      { hex: '#ff8a50', name: 'Amber', use: 'Credit running low' },
      { hex: '#b197fc', name: 'Lilac', use: 'New posts in zones' },
    ],
  },
];

const TYPE = [
  {
    name: 'Hero number',
    spec: '72–128 · 600 · −0.06em',
    className: 'text-[72px] font-semibold tracking-[-0.06em]',
    text: '1,204',
  },
  {
    name: 'Screen title',
    spec: '40–64 · 600 · −0.055em',
    className: 'text-[48px] font-semibold tracking-[-0.055em]',
    text: 'Time’s up.',
  },
  {
    name: 'Sheet title',
    spec: '22 · 600 · −0.03em',
    className: 'text-[22px] font-semibold tracking-[-0.03em]',
    text: 'Plan a date',
  },
  {
    name: 'Name',
    spec: '17 · 500 · −0.02em',
    className: 'text-[17px] font-medium tracking-[-0.02em]',
    text: '@ada.sings',
  },
  {
    name: 'Body',
    spec: '15 · 400',
    className: 'text-[15px] text-white/65',
    text: 'A free minute, and one more if you want it.',
  },
  {
    name: 'Note',
    spec: '13 · 400',
    className: 'text-[13px] text-white/55',
    text: 'Yesterday · 2 min call · Food',
  },
  { name: 'Label', spec: 'Geist Mono 11 · caps · 0.16em', className: LABEL, text: 'Your matches' },
] as const;

const CORNERS = [
  { size: 12, use: 'Thumbs' },
  { size: 16, use: 'Bars, fields, sliders' },
  { size: 22, use: 'Tiles, people' },
  { size: 26, use: 'Wallet, sheets' },
  { size: 48, use: 'Main buttons, chips' },
];

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

const WALLET: MatchWallet = {
  creditMinor: 1_942_00,
  currency: 'NGN',
  plusUntil: null,
  verified: false,
  verification: null,
  tonight: null,
  prices: {
    minute: 100_00,
    second: 2_00,
    gift: { rose: 200_00, drink: 500_00 },
    badge: 0,
    plus: 1_500_00,
    plusDays: 30,
  },
  packs: [],
  payments: true,
  ledger: [],
};

const ZONES: MatchZones = {
  max: 5,
  zones: ['Food', 'Music', 'Books', 'Travel', 'Football', 'Deep talk'].map((name, index) => ({
    slug: name.toLowerCase(),
    name,
    line: '',
    members: null,
    joined: index % 2 === 0,
    unread: index === 0 ? 3 : 0,
  })),
};

const PEOPLE: MatchMatch[] = [
  {
    callId: 'sample-1',
    handles: { handle: 'ada.sings', x: '', instagram: 'adasings' },
    verified: true,
    gifts: [{ gift: 'rose', mine: true }],
    at: hoursAgo(26),
    zone: 'Food',
    talkedSeconds: 120,
  },
  {
    callId: 'sample-2',
    handles: { handle: 'bisi_o', x: '', instagram: '' },
    verified: false,
    gifts: [],
    at: hoursAgo(80),
    zone: null,
    talkedSeconds: 240,
  },
];

const date = (
  id: string,
  handle: string,
  status: MatchDate['status'],
  plan: MatchDate['plan'],
): MatchDate => ({
  id,
  callId: id,
  status,
  them: { handle, verified: false },
  plan,
  cancelledByMe: null,
  createdAt: hoursAgo(2),
});
const DATES: MatchDate[] = [
  date('plan', 'bisi_o', 'planning', {
    day: lagosDay(2),
    time: '16:00',
    kind: 'coffee',
    place: 'Café Neo, Lekki',
    mine: false,
  }),
  date('set', 'ada.sings', 'set', {
    day: lagosDay(3),
    time: '13:30',
    kind: 'food',
    place: '',
    mine: true,
  }),
];

const NOTICES: MatchNotice[] = [
  {
    id: '1',
    kind: 'date',
    title: '@bisi_o suggested a date',
    body: 'Coffee at Café Neo, Lekki. Accept it or suggest another.',
    at: hoursAgo(0.2),
    unread: true,
  },
  {
    id: '2',
    kind: 'missed',
    title: 'You missed a call from @ada.sings',
    body: 'Call them back from Your matches while Match is open.',
    at: hoursAgo(5),
    unread: false,
  },
  {
    id: '3',
    kind: 'gift',
    title: '@ada.sings sent you a rose',
    body: 'They’re in Your matches.',
    at: hoursAgo(30),
    unread: false,
  },
];

const nothing = () => undefined;

export function MatchStyleguide() {
  const [on, setOn] = useState(true);
  const [agreed, setAgreed] = useState(true);
  const [age, setAge] = useState<number | null>(27);
  const [joined, setJoined] = useState(ZONES.zones);
  /* Two people taking turns, for the orb to listen to. */
  const voice = useRef({
    levels: () => {
      const at = performance.now() / 1000;
      const loud = 0.35 + 0.3 * Math.abs(Math.sin(at * 5.3));
      return at % 6 < 3 ? { mine: loud, theirs: 0 } : { mine: 0, theirs: loud };
    },
  });

  return (
    <div className="relative isolate min-h-dvh overflow-hidden bg-[#0b0a09] text-[#f4f2ee]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-48 left-1/2 size-[44rem] -translate-x-1/2 rounded-full bg-[#ff5c8a]/12 blur-3xl" />
      </div>
      <main className="mx-auto w-full max-w-[40rem] space-y-16 px-5 py-10">
        <header>
          <a href="/" className="inline-flex items-baseline gap-2" aria-label="Back to Match">
            <span className="text-[26px] font-semibold tracking-[-0.06em]">match</span>
            <span className={cn('size-[7px] rounded-full', LOVE)} />
          </a>
          <h1 className="mt-10 text-[clamp(2.5rem,10vw,4rem)] font-semibold leading-[0.98] tracking-[-0.055em]">
            Style <span className={cn('block', SOFT)}>guide</span>
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/65">
            A dark room, soft glass and orbs in place of faces. Pink is for the step forward, and
            white for your wallet.
          </p>
        </header>

        <Section title="Colour">
          {COLOURS.map(({ group, colours }) => (
            <div key={group}>
              <p className="text-[15px] font-medium">{group}</p>
              <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-5">
                {colours.map(({ hex, name, use }) => (
                  <li key={hex}>
                    <span
                      className="block h-16 rounded-[16px] shadow-[inset_0_0_0_1px_rgb(255_255_255_/_0.12)]"
                      style={{ background: hex }}
                    />
                    <p className="mt-2 text-[14px] font-medium">{name}</p>
                    <p className="font-mono text-[12px] text-white/55">{hex}</p>
                    <p className="mt-0.5 text-[12px] leading-snug text-white/55">{use}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <p className="text-[15px] font-medium">The love gradient</p>
            <div className={cn('mt-3 h-16 rounded-[16px]', LOVE)} />
            <p className="mt-2 text-[13px] text-white/55">
              For the main button, and for anything switched on or chosen in setup.
            </p>
          </div>
          <div>
            <p className="text-[15px] font-medium">Glass</p>
            <div className="mt-3 grid grid-cols-4 gap-2 text-[12px] text-white/70">
              {[
                ['bg-white/[0.05]', '5%', 'Closed'],
                ['bg-white/[0.07]', '7%', 'Inside a card'],
                ['bg-white/[0.09]', '9%', 'Open'],
                ['bg-white/[0.11]', '11%', 'Tiles'],
              ].map(([fill, share, use]) => (
                <div key={share} className={cn('rounded-[16px] p-3', fill)}>
                  <b className="block text-[14px] font-medium text-white">{share}</b>
                  {use}
                </div>
              ))}
            </div>
          </div>
        </Section>

        <Section title="Type" note="Geist for everything said, Geist Mono for small labels.">
          <ul className="space-y-6">
            {TYPE.map(({ name, spec, className, text }) => (
              <li key={name}>
                <p className={cn(className, 'leading-tight')}>{text}</p>
                <p className="mt-1.5 text-[12px] text-white/45">
                  {name} · {spec}
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Corners" note="Smaller things have tighter corners than what holds them.">
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {CORNERS.map(({ size, use }) => (
              <li key={size}>
                <span className="block h-20 bg-white/[0.11]" style={{ borderRadius: size }} />
                <p className="mt-2 text-[14px] font-medium">{size === 48 ? 'Full' : size}</p>
                <p className="text-[12px] leading-snug text-white/55">{use}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Buttons" note="Pink for the step forward, quiet for the rest.">
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={PRIMARY}>
              Find someone
            </button>
            <button type="button" className={QUIET}>
              Done
            </button>
            <button type="button" className={cn(CHIP, 'px-3.5 py-2 text-[13px]')}>
              Tomorrow
            </button>
            <button type="button" className={LINK}>
              Tell a friend
            </button>
          </div>
        </Section>

        <Section
          title="Controls"
          note="Soft bars with a white thumb. They fill with the gradient when on."
        >
          <div className="flex items-center justify-between">
            <span className="text-[15px]">Missed calls</span>
            <Switch on={on} label="Missed calls" onToggle={() => setOn(!on)} />
          </div>
          <BigCheck checked={agreed} onChange={setAgreed}>
            I’m 18 or over.
          </BigCheck>
          <AgeSlider value={age} onChange={setAge} />
          <ZoneChips
            zones={joined}
            max={ZONES.max}
            onToggle={(slug) =>
              setJoined((zones) =>
                zones.map((zone) =>
                  zone.slug === slug ? { ...zone, joined: !zone.joined } : zone,
                ),
              )
            }
          />
          <label className="block">
            <span className={LABEL}>Where · optional</span>
            <input
              placeholder="A public place, e.g. Café Neo, Lekki"
              className={cn(
                FIELD,
                'mt-2 block w-full px-4 py-3 text-[15px] placeholder:text-white/30',
              )}
            />
          </label>
          <div className="space-y-2">
            <SlideToCall name="a match" disabled={false} note="" onCall={nothing} />
            <SlideToCall name="a match" disabled note="Calls open 8pm" onCall={nothing} />
            <p className="text-[13px] text-white/55">
              Calling a person takes a slide, so nobody is rung by a stray tap. Green means a call.
            </p>
          </div>
        </Section>

        <Section
          title="Orbs"
          note="Nobody has a photo, so everyone is an orb. Someone’s colours stay the same."
        >
          <div className="flex flex-wrap gap-3">
            {Array.from({ length: 10 }, (_, index) => (
              <ZoneOrb key={index} tone={index * 36} className="size-12" />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 text-center text-[13px] text-white/55">
            <figure className={CARD}>
              <TwoOrbs className="w-full" />
              <figcaption className="mt-3">Looking for someone</figcaption>
            </figure>
            <figure className={CARD}>
              <TwoOrbs joined className="w-full" />
              <figcaption className="mt-3">Found</figcaption>
            </figure>
            <figure className={CARD}>
              <VoiceOrb voice={voice} muted={false} className="mx-auto aspect-square w-full" />
              <figcaption className="mt-3">On a call: blue is you, amber is them</figcaption>
            </figure>
            <figure className={CARD}>
              <MorphShape set="love" className="mx-auto aspect-square w-full" />
              <figcaption className="mt-3">Before Match opens</figcaption>
            </figure>
          </div>
        </Section>

        <Section
          title="Lobby"
          note="In this order: shortcuts, the people you met, wallet, zones, then Temi. A tile turns white while you’re on it."
        >
          <QuickTiles
            profile={{ handle: 'tolu', city: 'Lagos' }}
            wallet={WALLET}
            dates={DATES}
            invite={{
              code: '',
              link: '',
              bonusMinor: 200_00,
              cap: 20,
              joined: 0,
              talked: 0,
              earnedMinor: 0,
              owed: false,
            }}
            spentMinor={558_00}
            onWallet={nothing}
            onYou={nothing}
            onDates={nothing}
          />
          <MatchList
            matches={PEOPLE}
            wallet={WALLET}
            pending={null}
            canCall
            ringing={false}
            opensAt="8pm"
            onCall={nothing}
            onGift={nothing}
          />
          <LobbyTiles
            profile={{ billing: 'second' }}
            wallet={WALLET}
            plus={false}
            zones={ZONES}
            companions={{
              secondMinor: 1_00,
              companions: [{ id: 'temi', name: 'Temi', about: '', notes: '', calls: 0 }],
            }}
            onCompanion={nothing}
            onZones={nothing}
            onWallet={nothing}
          />
        </Section>

        <Section
          title="Dates"
          note="Pink asks, green is settled. Safety notes come with every date."
        >
          <div className="text-center">
            <DateButton said={false} mutual={false} busy={false} onSay={nothing} onPlan={nothing} />
            <DateButton said mutual={false} busy={false} onSay={nothing} onPlan={nothing} />
            <DateButton said mutual busy={false} onSay={nothing} onPlan={nothing} />
          </div>
          <DatesSection
            dates={DATES}
            busy={null}
            onPlan={nothing}
            onAccept={nothing}
            onCancel={nothing}
          />
        </Section>

        <Section
          title="Notifications"
          note="Behind the bell, one line for each thing. Pink until you’ve seen it."
        >
          <div className="rounded-[22px] border border-white/12 bg-[#18141a] p-2">
            <NoticeList notices={NOTICES} onGo={nothing} />
          </div>
        </Section>

        <Section title="Words">
          <ul className="space-y-4 text-[15px] leading-relaxed text-white/65">
            <li>
              <b className="font-medium text-white">Say the price where it’s spent.</b> “Send a
              rose, ₦200.”
            </li>
            <li>
              <b className="font-medium text-white">Buttons say what happens.</b> “Find someone”,
              “Plan it”, “Call it off”.
            </li>
            <li>
              <b className="font-medium text-white">Nobody is embarrassed.</b> “If they want a date
              too, you’ll both be told. They won’t know otherwise.”
            </li>
            <li>
              <b className="font-medium text-white">Temi is always called an AI.</b> “Talk to Temi,
              our AI.”
            </li>
          </ul>
          <p className={EYEBROW}>18+ only · Voice only</p>
        </Section>
      </main>
    </div>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-[26px] font-semibold tracking-[-0.04em]">{title}</h2>
      {note && <p className="mt-1.5 text-[15px] leading-relaxed text-white/60">{note}</p>}
      <div className="mt-6 space-y-8">{children}</div>
    </section>
  );
}
