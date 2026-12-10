import { BillingCard, PlusCard, VerifyCard, WalletCard } from '../money';
import { BrandCardsRow } from '../brandcards';
import { GiftCardsCard } from '../giftcards';
import type {
  MatchBilling,
  MatchBrandCards,
  MatchBrandOrder,
  MatchGiftCard,
  MatchGiftCards,
  MatchProfile,
  MatchWallet,
} from '../matchApi';
import { DrawerHeader } from './DrawerHeader';

/**
 * Everything you can spend money on, in one place.
 *
 * Credit, Match+, how extra time is billed, the Verified badge, gift cards and
 * the brand shelf used to be six cards stacked on the lobby, each in the same
 * panel as "Country" and "Ping me when someone's free". One of them is the
 * reason somebody opens this screen; none of them is a reason to open Match.
 *
 * The cards themselves are untouched — they hold the payment flows, the
 * pending states and the verification upload, and none of that wanted
 * rewriting to move house. Only the balance is restated, big and bare at the
 * top, because it is what this screen is actually about.
 */
export function WalletDrawer({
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
}: {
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
}) {
  return (
    <div className="space-y-5">
      <DrawerHeader title="Wallet" onBack={onBack} />

      <WalletCard wallet={wallet} pending={pending} onTopUp={onTopUp} hero />

      <PlusCard wallet={wallet} onBuy={onBuyPlus} pending={pending} />
      <BillingCard
        billing={profile.billing ?? 'second'}
        prices={wallet.prices}
        plus={plus}
        onChange={(billing) => void onSaveSetting({ billing })}
      />
      <VerifyCard wallet={wallet} onStart={onStartVerification} onSubmit={onSubmitVerification} />
      {giftCards && (
        <GiftCardsCard
          data={giftCards}
          pending={pending}
          onBuy={onBuyGiftCard}
          onRedeem={onRedeem}
          onShow={onShowGiftCard}
        />
      )}
      {brandCards && (
        <BrandCardsRow data={brandCards} onOpen={onBrowseBrands} onShow={onShowBrand} />
      )}
    </div>
  );
}
