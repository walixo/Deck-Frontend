import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MorphShape } from '@/components/deckgames/MorphShape';
import { cn } from '@/lib/utils';
import { isIOS } from '../device';
import { DatesSection } from '../dates';
import { RecapCard } from '../habits';
import { EntryCard, TonightBanner } from '../money';
import { other, people, plural, timeOf } from '../util';
import { EYEBROW, PRIMARY } from '../styles';
import type {
  MatchCompanion,
  MatchCompanions,
  MatchBrandCards,
  MatchBrandOrder,
  MatchGift,
  MatchGiftCard,
  MatchGiftCards,
  MatchDate,
  MatchHandles,
  MatchInvite,
  MatchMatch,
  MatchProfile,
  MatchRecap,
  MatchSettingChange,
  MatchWallet,
  MatchZones,
  Online,
} from '../matchApi';
import { Countdown } from './Countdown';
import { LobbyTiles, QuickTiles } from './LobbyTiles';
import { MatchList } from './MatchList';
import { PolicyNotice } from './PolicyNotice';
import { WalletDrawer } from './WalletDrawer';
import { YouDrawer } from './YouDrawer';
import { ZonesDrawer } from './zones/ZonesDrawer';

/** Where in the lobby something can send you. */
export type LobbyPlace = 'wallet' | 'zones' | 'dates' | 'matches';

/**
 * The lobby: whether you can talk to someone right now, and who you already
 * met. Nothing else.
 *
 * It used to be thirteen sections in one scroll — the hero, six ways to spend
 * money, five settings, your matches — every one of them in the same glass
 * panel, so "Find someone" and "Country: United Kingdom" carried identical
 * weight. The money and the settings now live behind two rows at the foot of
 * this screen; what is left is the state of the night, the one action, and the
 * people you came back for.
 *
 * Matches stay here rather than moving into a drawer with the rest. They are
 * the only reason to open Match outside eight and ten, and the closed hours
 * are empty enough already.
 */
export function Lobby({
  profile,
  online,
  matches,
  wallet,
  pending,
  onFind,
  companions,
  onCompanion,
  startIn = null,
  zones,
  onZones,
  onFindIn,
  onCallBack,
  ringing,
  dates,
  dateBusy,
  onPlanDate,
  onAcceptDate,
  onCancelDate,
  onSaveHandles,
  onTogglePings,
  onRequestSection,
  onSignOut,
  onTopUp,
  onBuyPlus,
  onJoinNight,
  onGift,
  onStartVerification,
  onSubmitVerification,
  giftCards,
  onBuyGiftCard,
  onRedeem,
  onShowGiftCard,
  brandCards,
  onBrowseBrands,
  onShowBrand,
  onSaveSetting,
  recap,
  invite,
  onNotice,
}: {
  profile: MatchProfile;
  online: Online | null;
  matches: MatchMatch[];
  wallet: MatchWallet | null;
  pending: string | null;
  onFind: () => void;
  companions: MatchCompanions | null;
  onCompanion: (companion: MatchCompanion) => void;
  /** Where to open: a drawer, or a part of the lobby. For someone sent here to top up, or by the bell. */
  startIn?: LobbyPlace | null;
  /** Every zone and which they are in; null until loaded. */
  zones: MatchZones | null;
  onZones: (change: MatchZones | ((current: MatchZones) => MatchZones)) => void;
  /** Looks for someone in one zone first. */
  onFindIn: (zone: string) => void;
  /** Calls back someone from Your matches by their Match handle. */
  onCallBack: (match: MatchMatch) => void;
  /** A call back is ringing, either way: no second one from here. */
  ringing: boolean;
  dates: MatchDate[];
  /** The date with an action under way. */
  dateBusy: string | null;
  onPlanDate: (date: MatchDate) => void;
  onAcceptDate: (date: MatchDate) => void;
  onCancelDate: (date: MatchDate) => void;
  onSaveHandles: (handles: MatchHandles) => Promise<boolean>;
  onTogglePings: () => void;
  onRequestSection: (note: string) => Promise<boolean>;
  onSignOut: () => void;
  onTopUp: (amountMinor: number) => void;
  onBuyPlus: () => void;
  onJoinNight: () => void;
  onGift: (callId: string, gift: MatchGift) => void;
  onStartVerification: () => Promise<string | null>;
  onSubmitVerification: (photo: string) => Promise<boolean>;
  giftCards: MatchGiftCards | null;
  onBuyGiftCard: () => void;
  onRedeem: (code: string) => Promise<boolean>;
  onShowGiftCard: (card: MatchGiftCard) => void;
  brandCards: MatchBrandCards | null;
  onBrowseBrands: () => void;
  onShowBrand: (order: MatchBrandOrder) => void;
  onSaveSetting: (change: MatchSettingChange) => Promise<boolean>;
  recap: MatchRecap | null;
  invite: MatchInvite | null;
  onNotice: (text: string) => void;
}) {
  const [drawer, setDrawer] = useState<'wallet' | 'you' | 'zones' | null>(
    startIn === 'wallet' || startIn === 'zones' ? startIn : null,
  );
  const [walletAt, setWalletAt] = useState<'usage' | 'invite'>();
  const datesSection = useRef<HTMLDivElement>(null);
  const matchesSection = useRef<HTMLDivElement>(null);
  const [place] = useState(startIn);
  useEffect(() => {
    const part = place === 'dates' ? datesSection : place === 'matches' ? matchesSection : null;
    part?.current?.scrollIntoView({ block: 'center' });
  }, [place]);
  /* The tiles sit well down the lobby, so a drawer opens from its own top
     rather than at the lobby's scroll. The wallet then moves to a card if asked. */
  useLayoutEffect(() => {
    if (drawer) window.scrollTo(0, 0);
  }, [drawer]);
  const them = other(profile.gender);
  const plus = Boolean(wallet?.plusUntil ?? profile.plusUntil);
  /* The Match+ hour after closing counts as open, for members. */
  const late = Boolean(online && !online.hours.open && online.late.open);
  /* Calling back follows the hours: open, or the late window for Match+ (the
     server also needs the other person to be a member then). */
  const canCall = Boolean(online?.hours.open || (late && profile.plusUntil));
  const open = (online?.hours.open ?? true) || (late && plus);
  /* A paid themed night: the way in replaces Find until they have joined. */
  const entry =
    online?.hours.open && wallet?.tonight?.theme && wallet.tonight.theme.entryMinor > 0
      ? wallet.tonight
      : null;
  const mustJoin = Boolean(entry && !entry.entered);

  if (drawer === 'wallet' && wallet) {
    return (
      <WalletDrawer
        at={walletAt}
        wallet={wallet}
        profile={profile}
        pending={pending}
        plus={plus}
        giftCards={giftCards}
        brandCards={brandCards}
        onBack={() => setDrawer(null)}
        onTopUp={onTopUp}
        onBuyPlus={onBuyPlus}
        onStartVerification={onStartVerification}
        onSubmitVerification={onSubmitVerification}
        onBuyGiftCard={onBuyGiftCard}
        onRedeem={onRedeem}
        onShowGiftCard={onShowGiftCard}
        onBrowseBrands={onBrowseBrands}
        onShowBrand={onShowBrand}
        onSaveSetting={onSaveSetting}
        invite={invite}
        onNotice={onNotice}
      />
    );
  }

  if (drawer === 'zones' && zones) {
    return (
      <ZonesDrawer
        zones={zones}
        open={open}
        opensAt={online ? timeOf(online.hours.opensAt) : 'later'}
        onZones={onZones}
        onFind={onFindIn}
        onBack={() => setDrawer(null)}
        onNotice={onNotice}
      />
    );
  }

  if (drawer === 'you') {
    return (
      <YouDrawer
        profile={profile}
        online={online}
        onBack={() => setDrawer(null)}
        onSaveHandles={onSaveHandles}
        onTogglePings={onTogglePings}
        onRequestSection={onRequestSection}
        onSaveSetting={onSaveSetting}
        zones={zones}
        onZones={onZones}
        onNotice={onNotice}
        onSignOut={onSignOut}
      />
    );
  }

  return (
    <div className="space-y-10">
      {profile.policyNotice && (
        <PolicyNotice version={profile.policyNotice} onSave={onSaveSetting} />
      )}
      {open ? (
        <div className="text-center">
          <p className={EYEBROW}>
            {late
              ? `Match+ hour · until ${timeOf(online!.late.closesAt)}`
              : `Live now${online ? ` · until ${timeOf(online.hours.closesAt)}` : ''}`}
          </p>
          <p className="mt-2 text-[clamp(4.5rem,22vw,8rem)] font-semibold leading-none tracking-[-0.06em] tabular-nums">
            {online?.live
              ? online.live.total.toLocaleString()
              : online?.available[them]
                ? 'Busy'
                : 'Quiet'}
          </p>
          <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-white/60">
            {online?.live ? (
              <>
                <b className="font-semibold text-white">{people(them, online.live[them])}</b> you
                could meet · {people(profile.gender, online.live[profile.gender])}
              </>
            ) : online?.available[them] ? (
              `${plural(them)} are on now. Press Find someone.`
            ) : (
              'Quiet right now — nobody on the other side yet. Press Find someone and you’ll be first in line.'
            )}
          </p>
          {!mustJoin && (
            <button
              type="button"
              onClick={onFind}
              className={cn(PRIMARY, 'mt-9 w-full max-w-xs py-5 text-[13px]')}
            >
              Find someone
            </button>
          )}
          {entry && <EntryCard night={entry} onJoin={onJoinNight} pending={pending} />}
          <TonightBanner
            night={entry && online?.tonight ? { ...online.tonight, theme: null } : online?.tonight}
          />
          <p className="mt-4 text-[13px] text-white/45">
            A free minute, and one more if you want it. Voice only — leave whenever you like.
          </p>
          {isIOS() && (
            <p className="mx-auto mt-3 max-w-xs text-[12px] text-white/40">
              On iPhone, keep Match open during a call — locking the screen ends it.
            </p>
          )}
        </div>
      ) : (
        <div className="text-center">
          <MorphShape set="love" className="mx-auto -mb-2 aspect-square w-full max-w-[12rem]" />
          <p className={EYEBROW}>
            Opens {online ? timeOf(online.hours.opensAt) : '8pm'} · Lagos time
          </p>
          {online && (
            /* The wait began at last night's close: tonight's close, a day back. */
            <Countdown
              to={online.hours.opensAt}
              from={online.hours.closesAt - 24 * 60 * 60 * 1000}
            />
          )}
          <p className="mt-6 text-[15px] text-white/60">
            Match is live every night{' '}
            {online ? `${timeOf(online.hours.opensAt)}–${timeOf(online.hours.closesAt)}` : '8–11pm'}
            , Lagos time.
          </p>
          {late && (
            <p className="mx-auto mt-3 max-w-xs text-[14px] text-white/70">
              Match+ members are still talking until {timeOf(online!.late.closesAt)}.
            </p>
          )}
          <TonightBanner night={online?.tonight} />
        </div>
      )}

      {/* The streak is a reason to come back tonight, which is what this
          screen is for; it hides itself until there is one to show. */}
      {recap && <RecapCard recap={recap} />}

      {dates.length > 0 && (
        <div ref={datesSection}>
          <DatesSection
            dates={dates}
            busy={dateBusy}
            onPlan={onPlanDate}
            onAccept={onAcceptDate}
            onCancel={onCancelDate}
          />
        </div>
      )}

      <QuickTiles
        profile={profile}
        wallet={wallet}
        dates={dates}
        invite={invite}
        onWallet={(at) => {
          setWalletAt(at);
          setDrawer('wallet');
        }}
        onYou={() => setDrawer('you')}
        onDates={() =>
          datesSection.current
            ? datesSection.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
            : onNotice('After a full call, tap “Go on a date”. If they do too, you plan it here.')
        }
      />

      {matches.length > 0 && (
        <div ref={matchesSection}>
          <MatchList
            matches={matches}
            wallet={wallet}
            pending={pending}
            canCall={canCall}
            ringing={ringing}
            opensAt={online && !online.hours.open ? timeOf(online.hours.opensAt) : '8pm'}
            onCall={onCallBack}
            onGift={onGift}
          />
        </div>
      )}

      {/* The rest of Match, below tonight and the people you met. */}
      <LobbyTiles
        profile={profile}
        wallet={wallet}
        plus={plus}
        zones={zones}
        companions={companions}
        onCompanion={onCompanion}
        onZones={() => setDrawer('zones')}
        onWallet={() => {
          setWalletAt(undefined);
          setDrawer('wallet');
        }}
      />
    </div>
  );
}
