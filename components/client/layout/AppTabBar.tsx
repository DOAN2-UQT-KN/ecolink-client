import { useTranslation } from 'react-i18next';
import { TbCompass, TbDots, TbPlus } from 'react-icons/tb';

import { useActingIdentity } from '@/hooks/useActingIdentity';
import { Link, usePathname } from '@/libs/router';

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../shared/DropdownMenu';
import { getActiveHref, getOrgSlugFromPath, HOME_ITEMS, HUB_ITEMS, orgHubItems, primaryAction, type NavItem, type NavMode } from './navConfig';

const TAB = 'flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-foreground/70 aria-[current=page]:font-semibold aria-[current=page]:text-[#665814]';

/** Bottom tabs of the signed-in shell under 820 px: two direct tabs, the primary action (+), one direct tab and a menu tab. */
export function AppTabBar({ mode }: { mode: NavMode }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const orgSlug = getOrgSlugFromPath(pathname);
  const visible = mode === 'org' && orgSlug ? orgHubItems(orgSlug) : mode === 'profile' ? HUB_ITEMS : HOME_ITEMS;
  const active = getActiveHref(visible, pathname);
  const action = primaryAction(useActingIdentity().active);
  // Profile: items with group "more" live under "More"; Home: the "explore" group is the menu.
  const menu = mode === 'org' ? [] : mode === 'profile' ? visible.filter((item) => item.group === 'more') : visible.filter((item) => item.group === 'explore');
  const direct = visible.filter((item) => !menu.includes(item));
  const menuActive = menu.some((item) => item.href === active);
  const MenuIcon = mode === 'profile' ? TbDots : TbCompass;

  const link = ({ href, label, icon: Icon }: NavItem) => (
    <Link key={href} href={href} aria-current={href === active ? 'page' : undefined} className={TAB}>
      <Icon className="size-6" aria-hidden />
      <span className="max-w-full truncate">{t(label)}</span>
    </Link>
  );

  return (
    <nav
      aria-label={mode === 'org' ? t('Organization sections') : mode === 'profile' ? t('Profile sections') : t('Main')}
      className="fixed inset-x-0 bottom-0 z-40 flex items-end border-t border-[rgba(136,122,71,0.3)] bg-[rgba(245,244,235,0.96)] pb-[env(safe-area-inset-bottom)] backdrop-blur min-[820px]:hidden"
    >
      {direct.slice(0, 2).map(link)}
      <div className="flex flex-1 justify-center">
        <Link
          href={action.href}
          aria-label={t(action.label)}
          className="-mt-5 grid size-14 place-items-center rounded-full bg-[#665814] text-white shadow-lg"
        >
          <TbPlus className="size-7" aria-hidden />
        </Link>
      </div>
      {direct.slice(2).map(link)}
      {menu.length > 0 && (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-current={menuActive ? 'page' : undefined} className={TAB}>
            <MenuIcon className="size-6" aria-hidden />
            <span className="max-w-full truncate">{t(mode === 'profile' ? 'More' : 'Explore')}</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="end" className="min-w-[200px]">
          {menu.map(({ href, label, icon: Icon }) => (
            <DropdownMenuItem key={href} asChild>
              <Link href={href} aria-current={href === active ? 'page' : undefined}>
                <Icon className="size-4" aria-hidden />
                {t(label)}
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      )}
    </nav>
  );
}

export default AppTabBar;
