import { useEffect, useRef, useState } from 'react';
import { BillingCard, PlusCard, VerifyCard, WalletCard } from '../money';
import { BrandCardsRow } from '../brandcards';
import { GiftCardsCard } from '../giftcards';
import { InviteCard } from '../habits';
import { naira } from '../credit';
import { LABEL } from '../styles';
import type {
  MatchBilling,
  MatchBrandCards,
  MatchBrandOrder,
  MatchGiftCard,
  MatchGiftCards,
  MatchInvite,
  MatchProfile,
  MatchWallet,
} from '../matchApi';
import { PuffyIcon, type PuffyKind } from '../PuffyIcon';
import { DrawerHeader } from './DrawerHeader';
import { SpendingCard } from './SpendingCard';

/**
 * Everything you can spend money on, one row each.
 *
 * Credit, Match+, how extra time is billed, the Verified badge, gift cards and
 * the brand shelf used to be six full cards stacked on the lobby, in the same
 * panel as "Country" and "Ping me when someone's free". Stacked, they are six
 * screens of marketing to scroll past; as rows they are a list you can read in
 * one look, each saying what it costs or what it is set to right now.
 *
 * A row opens that one card on its own, rather than unfolding it in place.
 * Every card here carries a payment flow, a pending state or a photo upload,
 * and giving each a second way to render — bare, inside a row — would have
 * meant editing all of them to move house. This way they are untouched: the
 * drawer only decides which one you are looking at.
 */

type View = 'plus' | 'time' | 'badge' | 'giftcards' | 'brands';

export function WalletDrawer({
  at,
  wallet,
  profile,
  pending,
  plus,
  giftCards,
  brandCards,
  onBack,
  onTopUp,
  onBuyPlus,
  onStartVerification,
  onSubmitVerification,
  onBuyGiftCard,
  onRedeem,
  onShowGiftCard,
  onBrowseBrands,
  onShowBrand,
  onSaveSetting,
  invite,
  onNotice,
}: {
  /** The card to open at, when a lobby tile asked for one. */
  at?: 'usage' | 'invite';
  wallet: MatchWallet;
  profile: MatchProfile;
  pending: string | null;
  plus: boolean;
  giftCards: MatchGiftCards | null;
  brandCards: MatchBrandCards | null;
  onBack: () => void;
  onTopUp: (amountMinor: number) => void;
  onBuyPlus: () => void;
  onStartVerification: () => Promise<string | null>;
  onSubmitVerification: (photo: string) => Promise<boolean>;
  onBuyGiftCard: () => void;
  onRedeem: (code: string) => Promise<boolean>;
  onShowGiftCard: (card: MatchGiftCard) => void;
  onBrowseBrands: () => void;
  onShowBrand: (order: MatchBrandOrder) => void;
  onSaveSetting: (change: { billing?: MatchBilling }) => Promise<boolean>;
  invite: MatchInvite | null;
  onNotice: (text: string) => void;
}) {
  const [view, setView] = useState<View | null>(null);
  const balance = useRef<HTMLDivElement>(null);
  const usageCard = useRef<HTMLDivElement>(null);
  const inviteCard = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const card = at === 'usage' ? usageCard : at === 'invite' ? inviteCard : null;
    card?.current?.scrollIntoView({ block: 'center' });
  }, [at]);
  const billing = profile.billing ?? 'second';

  const rows: {
    id: View;
    icon: PuffyKind;
    name: string;
    note: string;
    value: string;
    show: boolean;
  }[] = [
    {
      id: 'plus',
      icon: 'heart',
      name: 'Match+',
      note: 'Unlimited extra time, an hour more, live pings',
      value: plus ? 'Active' : naira(wallet.prices.plus),
      show: true,
    },
    {
      id: 'time',
      icon: 'clock',
      name: 'Extra time',
      note: 'How you pay once the free minutes run out',
      value: billing === 'second' ? 'Per second' : 'Per minute',
      show: true,
    },
    {
      id: 'badge',
      icon: 'seal',
      name: 'Verified badge',
      note: 'One selfie, checked by a person, then deleted',
      value: wallet.verified ? 'Active' : wallet.prices.badge ? naira(wallet.prices.badge) : 'Free',
      show: true,
    },
    {
      id: 'giftcards',
      icon: 'gift',
      name: 'Gift cards',
      note: 'Credit or Match+, sent to someone',
      value: giftCards?.cards.length ? `${giftCards.cards.length} yours` : 'Buy one',
      show: Boolean(giftCards),
    },
    {
      id: 'brands',
      icon: 'card',
      name: 'Brand cards',
      note: 'Chowdeck, Jumia and the rest, bought with credit',
      value: 'Browse',
      show: Boolean(brandCards),
    },
  ];

  if (view) {
    return (
      <div className="space-y-5">
        {/* Named for where back goes, not for what is below it: every card
            here opens with its own heading, and two "Match+" in sixty pixels
            reads as a mistake. */}
        <DrawerHeader title="Wallet" onBack={() => setView(null)} />
        {view === 'plus' && <PlusCard wallet={wallet} onBuy={onBuyPlus} pending={pending} />}
        {view === 'time' && (
          <BillingCard
            billing={billing}
            prices={wallet.prices}
            plus={plus}
            onChange={(next) => void onSaveSetting({ billing: next })}
          />
        )}
        {view === 'badge' && (
          <VerifyCard
            wallet={wallet}
            onStart={onStartVerification}
            onSubmit={onSubmitVerification}
          />
        )}
        {view === 'giftcards' && giftCards && (
          <GiftCardsCard
            data={giftCards}
            pending={pending}
            onBuy={onBuyGiftCard}
            onRedeem={onRedeem}
            onShow={onShowGiftCard}
          />
        )}
        {view === 'brands' && brandCards && (
          <BrandCardsRow data={brandCards} onOpen={onBrowseBrands} onShow={onShowBrand} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <DrawerHeader title="Wallet" onBack={onBack} />

      <div ref={balance} className="scroll-mt-6">
        <WalletCard wallet={wallet} pending={pending} onTopUp={onTopUp} hero />
      </div>

      {/* Top up goes back to the balance's own amounts, rather than picking one. */}
      <div ref={usageCard}>
        <SpendingCard
          onTopUp={() => balance.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        />
      </div>

      <section>
        <p className={LABEL}>Spend it on</p>
        <ul className="mt-3 overflow-hidden rounded-[20px] border border-white/10 bg-white/[0.03]">
          {rows
            .filter((row) => row.show)
            .map((row) => (
              <SpendRow key={row.id} {...row} onOpen={() => setView(row.id)} />
            ))}
        </ul>
      </section>

      {/* Here rather than on the lobby: it pays out in credit, and the
          lobby keeps to tonight. */}
      {invite && (
        <div ref={inviteCard}>
          <InviteCard invite={invite} onNotice={onNotice} />
        </div>
      )}
    </div>
  );
}

function SpendRow({
  icon,
  name,
  note,
  value,
  onOpen,
}: {
  icon: PuffyKind;
  name: string;
  note: string;
  value: string;
  onOpen: () => void;
}) {
  return (
    <li className="border-b border-white/[0.07] last:border-0">
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.04]"
      >
        <span className="flex min-w-0 items-center gap-3">
          <PuffyIcon kind={icon} className="size-11 shrink-0" />
          <span className="min-w-0">
            <span className="block text-[15px] font-medium">{name}</span>
            <span className="mt-0.5 block text-[12.5px] leading-snug text-white/50">{note}</span>
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2.5">
          <span className="font-mono text-[12.5px] tabular-nums text-white/70">{value}</span>
          <span aria-hidden="true" className="text-white/35">
            ›
          </span>
        </span>
      </button>
    </li>
  );
}
