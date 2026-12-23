import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { TbLayoutSidebarLeftCollapse, TbLayoutSidebarLeftExpand, TbPlus } from 'react-icons/tb';

import { useActingIdentity } from '@/hooks/useActingIdentity';
import { Link, usePathname } from '@/libs/router';

import { ActingAsControl } from './ActingAsControl';
import { getActiveHref, getOrgSlugFromPath, HOME_ITEMS, HUB_ITEMS, type NavMode, orgHubItems, primaryAction } from './navConfig';

/** As an icon-only `rail` (globals.css) the label folds away in place, so icons glide instead of jumping. */
const LABEL =
  'min-w-0 max-w-44 truncate transition-[max-width,opacity] duration-250 ease-out rail:max-w-0 rail:text-clip rail:opacity-0 motion-reduce:transition-none';

/** The folded label, shown beside the rail on hover/focus. */
function RailTip({ children }: { children: string }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute left-full z-50 ml-2 hidden whitespace-nowrap rounded-[6px] bg-foreground px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 rail:block"
    >
      {children}
    </span>
  );
}

/** Left column of the signed-in shell (from 820 px): the items of the current mode and the primary action. */
export function AppSidebar({ mode, collapsed, onToggle }: { mode: NavMode; collapsed: boolean; onToggle: () => void }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const items =
    mode === 'org' ? orgHubItems(getOrgSlugFromPath(pathname) ?? '') : mode === 'profile' ? HUB_ITEMS : HOME_ITEMS;
  const active = getActiveHref(items, pathname);
  const action = primaryAction(useActingIdentity().active);
  const ToggleIcon = collapsed ? TbLayoutSidebarLeftExpand : TbLayoutSidebarLeftCollapse;
  const dir = mode === 'home' ? -1 : 1; // Home -> Profile/Org slides left, back slides right
  const reduce = useReducedMotion();
  const slide = {
    initial: (d: number) => ({ opacity: 0, x: reduce ? 0 : 24 * d }),
    animate: { opacity: 1, x: 0 },
    exit: (d: number) => ({ opacity: 0, x: reduce ? 0 : -24 * d }),
  };

  return (
    <aside className="sticky top-14 z-30 hidden overflow-x-hidden overflow-y-auto h-[calc(100dvh-3.5rem)] flex-col gap-4 py-4 rail:overflow-visible min-[820px]:flex">
      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
      <motion.nav
        key={mode}
        custom={dir}
        variants={slide}
        initial="initial"
        animate="animate"
        exit="exit"
        transition={{ duration: reduce ? 0 : 0.25, ease: 'easeOut' }}
        aria-label={mode === 'org' ? t('Organization sections') : mode === 'profile' ? t('Profile sections') : t('Main')}
        className="flex flex-col gap-0.5"
      >
        {items.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={href === active ? 'page' : undefined}
            className="group relative isolate flex min-w-0 items-center gap-3 rounded-[8px] px-3 py-2.5 rail:px-[22px] font-medium text-foreground/75 transition-[padding,color,background-color] duration-250 ease-out motion-reduce:transition-none !font-display-2 hover:bg-button-accent/5 hover:text-button-accent focus-visible:bg-button-accent/5 focus-visible:text-button-accent aria-[current=page]:font-semibold aria-[current=page]:text-button-accent"
          >
            {href === active && (
              <motion.span
                layoutId={`sidebar-active-${mode}`}
                layoutDependency={active}
                aria-hidden
                className="absolute inset-0 -z-10 rounded-[8px] bg-button-accent/10"
                transition={{ duration: reduce ? 0 : 0.25, ease: 'easeOut' }}
              />
            )}
            <Icon className="size-5 shrink-0" aria-hidden />
            <span className={LABEL}>{t(label)}</span>
            <RailTip>{t(label)}</RailTip>
          </Link>
        ))}
      </motion.nav>
      </AnimatePresence>
      <div className="flex flex-col gap-2 border-t border-[rgba(136,122,71,0.2)] pt-4">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? t('Expand sidebar') : t('Collapse sidebar')}
          title={collapsed ? t('Expand sidebar') : t('Collapse sidebar')}
          className="flex h-9 w-full shrink-0 cursor-pointer items-center justify-end rounded-[8px] px-3 text-foreground/75 outline-none transition-[padding,color,background-color] duration-250 ease-out hover:bg-button-accent/5 hover:text-button-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring rail:px-[22px] motion-reduce:transition-none max-[1179px]:hidden"
        >
          <ToggleIcon className="size-5" aria-hidden />
        </button>
        <Link href={action.href} className="btn btn-brown btn-medium btn-enabled group relative w-full px-4 py-[13px] rail:!gap-0 rail:px-0">
          <TbPlus aria-hidden />
          <span className={LABEL}>{t(action.label)}</span>
          <RailTip>{t(action.label)}</RailTip>
        </Link>
        <ActingAsControl variant="sidebar" />
      </div>
    </aside>
  );
}

export default AppSidebar;
