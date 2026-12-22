import type { IconType } from 'react-icons';
import {
  TbAlertTriangle,
  TbBellCog,
  TbBuildingCommunity,
  TbBuildingStore,
  TbClipboardList,
  TbFlag,
  TbGift,
  TbHome,
  TbInfoCircle,
  TbLeaf,
  TbMap2,
  TbReceipt,
  TbSpeakerphone,
  TbUserCircle,
  TbUsers,
} from 'react-icons/tb';

export type NavMode = 'home' | 'profile' | 'org';

/** `label` is an i18n key; `match` lists route bases (segment-aware; a trailing `$` means exact). */
export type NavItem = {
  href: string;
  label: string;
  icon: IconType;
  match: string[];
  group?: 'more' | 'explore';
};

export const HOME_ITEMS: NavItem[] = [
  { href: '/', label: 'Feed', icon: TbHome, match: ['/', '/sos'] },
  { href: '/campaigns', label: 'Campaigns', icon: TbSpeakerphone, match: ['/campaigns'] },
  { href: '/incidents', label: 'Reports', icon: TbAlertTriangle, match: ['/incidents'], group: 'explore' },
  { href: '/risk-map', label: 'Risk map', icon: TbMap2, match: ['/risk-map'], group: 'explore' },
  { href: '/organizations', label: 'Organizations', icon: TbBuildingCommunity, match: ['/organizations'], group: 'explore' },
  { href: '/gifts', label: 'Gift shop', icon: TbGift, match: ['/gifts'] },
];

export const HUB_ITEMS: NavItem[] = [
  { href: '/profile/account', label: 'Account', icon: TbUserCircle, match: ['/profile/account', '/profile$'] },
  { href: '/incidents/me', label: 'My reports', icon: TbClipboardList, match: ['/incidents/me'] },
  { href: '/campaigns/me', label: 'Joined campaigns', icon: TbFlag, match: ['/campaigns/me'] },
  { href: '/organizations/me', label: 'Joined organizations', icon: TbBuildingStore, match: ['/organizations/me'], group: 'more' },
  { href: '/profile/points', label: 'Green points', icon: TbLeaf, match: ['/profile/points'], group: 'more' },
  { href: '/profile/orders', label: 'Orders', icon: TbReceipt, match: ['/profile/orders'], group: 'more' },
  { href: '/profile/notification-settings', label: 'Notification settings', icon: TbBellCog, match: ['/profile/notification-settings'], group: 'more' },
];

const PROFILE_PREFIXES = ['/profile', '/incidents/me', '/campaigns/me', '/organizations/me'];

// Segment-aware, never `includes`: '/incidents' must not match '/incidents-x'; '/' only matches itself.
function matches(pathname: string, base: string) {
  if (base.endsWith('$')) return pathname === base.slice(0, -1);
  return pathname === base || pathname.startsWith(base + '/');
}

const ORG_HUB_RE = /^\/organizations\/([^/]+)\/manage(\/|$)/;

export const ORG_HUB_TABS = ['info', 'campaigns', 'members'] as const;

export function orgHubItems(slug: string): NavItem[] {
  const item = (tab: (typeof ORG_HUB_TABS)[number], label: string, icon: IconType): NavItem => {
    const href = `/organizations/${slug}/manage/${tab}`;
    return { href, label, icon, match: [href] };
  };
  return [
    item('info', 'Manage information', TbInfoCircle),
    item('campaigns', 'Organized campaigns', TbSpeakerphone),
    item('members', 'Members', TbUsers),
  ];
}

/** The "+" button: an organization runs campaigns, a person reports trash. */
export function primaryAction(org: { id: string } | null) {
  return org
    ? { href: `/campaigns/create?organizationId=${encodeURIComponent(org.id)}`, label: 'Create a campaign' }
    : { href: '/incidents/create', label: 'Report a trash point' };
}

export function getOrgSlugFromPath(pathname: string): string | undefined {
  return ORG_HUB_RE.exec(pathname)?.[1];
}

export function getNavMode(pathname: string): NavMode {
  if (ORG_HUB_RE.test(pathname)) return 'org';
  return PROFILE_PREFIXES.some((base) => matches(pathname, base)) ? 'profile' : 'home';
}

/** First item whose `match` hits wins. Call with the item list of `getNavMode(pathname)`. */
export function getActiveHref(items: NavItem[], pathname: string): string | undefined {
  return items.find((item) => item.match.some((base) => matches(pathname, base)))?.href;
}
