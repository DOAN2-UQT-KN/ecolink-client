import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { TbPlus } from 'react-icons/tb';

import { Link, usePathname } from '@/libs/router';

import { ActingAsControl } from './ActingAsControl';
import { getActiveHref, getOrgSlugFromPath, HOME_ITEMS, HUB_ITEMS, type NavMode, orgHubItems } from './navConfig';

/** Under 1180 px the rail is icon-only; the label stays in the DOM (accessible name) and shows on hover/focus. */
const LABEL =
  'min-[1180px]:truncate max-[1179px]:pointer-events-none max-[1179px]:absolute max-[1179px]:left-full max-[1179px]:z-50 max-[1179px]:ml-2 max-[1179px]:whitespace-nowrap max-[1179px]:rounded-[6px] max-[1179px]:bg-foreground max-[1179px]:px-2 max-[1179px]:py-1 max-[1179px]:text-xs max-[1179px]:text-white max-[1179px]:opacity-0 max-[1179px]:transition-opacity max-[1179px]:group-hover:opacity-100 max-[1179px]:group-focus-visible:opacity-100';

/** Left column of the signed-in shell (from 820 px): the items of the current mode and the report button. */
export function AppSidebar({ mode }: { mode: NavMode }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const items =
    mode === 'org' ? orgHubItems(getOrgSlugFromPath(pathname) ?? '') : mode === 'profile' ? HUB_ITEMS : HOME_ITEMS;
  const active = getActiveHref(items, pathname);
  const dir = mode === 'home' ? -1 : 1; // Home -> Profile/Org slides left, back slides right
  const reduce = useReducedMotion();
  const slide = {
    initial: (d: number) => ({ opacity: 0, x: reduce ? 0 : 24 * d }),
    animate: { opacity: 1, x: 0 },
    exit: (d: number) => ({ opacity: 0, x: reduce ? 0 : -24 * d }),
  };

  return (
    <aside className="sticky top-14 hidden overflow-x-hidden h-[calc(100dvh-3.5rem)] flex-col gap-4 py-4 min-[1180px]:overflow-y-auto min-[820px]:flex">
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
            className="group relative isolate flex min-w-0 items-center gap-3 rounded-[8px] px-3 py-2.5 max-[1179px]:justify-center max-[1179px]:px-0 font-medium text-foreground/75 transition-colors duration-200 !font-display-2 hover:bg-button-accent/5 hover:text-button-accent focus-visible:bg-button-accent/5 focus-visible:text-button-accent aria-[current=page]:font-semibold aria-[current=page]:text-button-accent"
          >
            {href === active && (
              <motion.span
                layoutId={`sidebar-active-${mode}`}
                aria-hidden
                className="absolute inset-0 -z-10 rounded-[8px] bg-button-accent/10"
                transition={{ duration: reduce ? 0 : 0.25, ease: 'easeOut' }}
              />
            )}
            <Icon className="size-5 shrink-0" aria-hidden />
            <span className={LABEL}>{t(label)}</span>
          </Link>
        ))}
      </motion.nav>
      </AnimatePresence>
      <div className="flex flex-col gap-2 border-t border-[rgba(136,122,71,0.2)] pt-4">
        <Link href="/incidents/create" className="btn btn-brown btn-medium btn-enabled group relative w-full px-4 py-[13px] max-[1179px]:px-0">
          <TbPlus aria-hidden />
          <span className={LABEL}>{t('Report a trash point')}</span>
        </Link>
        <ActingAsControl variant="sidebar" />
      </div>
    </aside>
  );
}

export default AppSidebar;
