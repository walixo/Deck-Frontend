import {
  AdjustmentsHorizontalIcon,
  BanknotesIcon,
  BuildingStorefrontIcon,
  ClipboardDocumentCheckIcon,
  ClipboardDocumentListIcon,
  CpuChipIcon,
  GlobeEuropeAfricaIcon,
  HandRaisedIcon,
  HeartIcon,
  MegaphoneIcon,
  PaintBrushIcon,
  PuzzlePieceIcon,
  Squares2X2Icon,
  SquaresPlusIcon,
  TruckIcon,
  TvIcon,
  UsersIcon,
} from '@heroicons/react/24/outline';
import type { AdminInsights, AdminOverview, WaitingKey } from '@/types';

type QueueKey = 'pendingListings' | 'awaitingFulfilment' | 'sellersOwed' | 'pendingAds';

export interface NavItem {
  to: string;
  label: string;
  icon: typeof Squares2X2Icon;
  /** A colour for its tile. Without one it is a plain outline icon. */
  tile?: string;
  /** Which count of waiting work it carries, and from which endpoint. */
  queue?: QueueKey;
  waiting?: WaitingKey;
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

/**
 * Every staff destination. The sidebar, the phone drawer, the page title and
 * search all read this, so a new section is added once.
 */
export const NAV: NavGroup[] = [
  {
    items: [
      { to: '/admin', label: 'Dashboard', icon: Squares2X2Icon },
      {
        to: '/admin/listings',
        label: 'Review',
        icon: ClipboardDocumentCheckIcon,
        queue: 'pendingListings',
      },
      { to: '/admin/orders', label: 'Orders', icon: TruckIcon, queue: 'awaitingFulfilment' },
      { to: '/admin/disbursements', label: 'Payouts', icon: BanknotesIcon, queue: 'sellersOwed' },
      { to: '/admin/ads', label: 'Ads', icon: MegaphoneIcon, queue: 'pendingAds' },
      { to: '/admin/users', label: 'People', icon: UsersIcon },
      { to: '/admin/audit', label: 'Trail', icon: ClipboardDocumentListIcon },
      { to: '/admin/site', label: 'Site', icon: AdjustmentsHorizontalIcon },
    ],
  },
  {
    label: 'Launches',
    items: [
      {
        to: '/admin/fundraises',
        label: 'Fundraises',
        icon: HandRaisedIcon,
        tile: 'bg-[#c2540a]',
        waiting: 'fundraises',
      },
      {
        to: '/admin/imports',
        label: 'Imports',
        icon: GlobeEuropeAfricaIcon,
        tile: 'bg-[#0b8f56]',
        waiting: 'imports',
      },
      {
        to: '/admin/acquisitions',
        label: 'Acquisitions',
        icon: BuildingStorefrontIcon,
        tile: 'bg-[#2f6fe0]',
        waiting: 'acquisitions',
      },
      {
        to: '/admin/categories',
        label: 'Categories',
        icon: SquaresPlusIcon,
        tile: 'bg-[#6d6d6d]',
      },
    ],
  },
  {
    label: 'Products',
    items: [
      {
        to: '/admin/match',
        label: 'Match',
        icon: HeartIcon,
        tile: 'bg-[#dd2c5e]',
        waiting: 'match',
      },
      {
        to: '/admin/games',
        label: 'Games',
        icon: PuzzlePieceIcon,
        tile: 'bg-[#7a4fe0]',
        waiting: 'games',
      },
      {
        to: '/admin/challenges',
        label: 'Circuit challenges',
        icon: CpuChipIcon,
        tile: 'bg-[#0a7ea8]',
        waiting: 'challenges',
      },
      { to: '/admin/tv', label: 'Deck TV', icon: TvIcon, tile: 'bg-[#c2540a]' },
      {
        to: '/admin/custom',
        label: 'Custom prints',
        icon: PaintBrushIcon,
        tile: 'bg-[#0b8f56]',
        waiting: 'custom',
      },
    ],
  },
];

export const ALL_ITEMS = NAV.flatMap((group) => group.items);

export function waitingCount(
  item: NavItem,
  overview: AdminOverview | undefined,
  insights: AdminInsights | undefined,
): number {
  if (item.queue) return overview?.queues[item.queue] ?? 0;
  if (item.waiting) return insights?.waiting[item.waiting] ?? 0;
  return 0;
}
