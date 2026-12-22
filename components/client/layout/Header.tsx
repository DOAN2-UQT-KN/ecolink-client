import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TbAlertTriangle, TbHome, TbMenu2, TbUserCircle } from 'react-icons/tb';

import Image from '@/components/ui/AppImage';
import { Link, usePathname, useRouter } from '@/libs/router';
import { cn } from '@/libs/utils';
import useAuthStore from '@/stores/useAuthStore';
import { clearAuthStorage } from '@/utils/logout';
import { signOut } from '@/apis/auth/signOut';
import { ADMIN_ROLE_ID } from '@/constants/roles';
import { useActingIdentity } from '@/hooks/useActingIdentity';
import showMessage, { MessageLevel, MessageType } from '@/utils/showMessage';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '../shared/DropdownMenu';
import LanguageSwitcher, { useSwitchLanguage } from '../shared/LanguageSwitcher';
import Logo from './Logo';
import { NotificationMenu } from './NotificationMenu';
import { ActingAsControl } from './ActingAsControl';
import { getActiveHref, getNavMode, HOME_ITEMS } from './navConfig';

/** Guests browse the discovery pages; the feed ("/") is their landing, reached by the logo. */
const GUEST_LINKS = HOME_ITEMS.filter((item) => item.href !== '/');

const PILL_LINK =
  'flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13.5px] font-medium text-foreground/75 transition-colors hover:bg-button-accent/10 aria-[current=page]:bg-button-accent aria-[current=page]:font-semibold aria-[current=page]:text-[#f5f4eb]';

export default function Header() {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const setLogoutSuccess = useAuthStore((s) => s.setLogoutSuccess);
  const signedIn = useAuthStore((s) => s.has_hydrated && s.is_authenticated) && Boolean(user);
  const mode = getNavMode(pathname);
  const onSosMap = pathname === '/maps';
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  const guestActive = getActiveHref(GUEST_LINKS, pathname);
  const { owned, active, activeId, setActiveId, isSuccess } = useActingIdentity();
  const { label: languageLabel, handleChange: switchLanguage } = useSwitchLanguage();

  const modes = [
    { mode: 'home', href: '/', label: 'Home', icon: TbHome },
    { mode: 'profile', href: active ? `/organizations/${active.slug}/manage` : '/profile/account', label: active ? "Organization's profile" : 'My profile', icon: TbUserCircle },
  ] as const;

  // Self-heal (FR-025), mounted once here: the stored org is no longer owned or no longer active.
  useEffect(() => {
    if (isSuccess && activeId && !owned.some((o) => o.id === activeId)) {
      setActiveId(null);
      showMessage({ type: MessageType.Toast, level: MessageLevel.Info, title: t('You are now acting as yourself') });
    }
  }, [isSuccess, activeId, owned, setActiveId, t]);

  // Sliding indicator: measure the active segment (also on resize, labels collapse under 820 px).
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const measure = () => {
      const el = nav.querySelector<HTMLElement>('[data-mode][aria-current=page]');
      setPill(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    return () => ro.disconnect();
  }, [signedIn, mode, onSosMap]);

  const logout = async () => {
    try {
      await signOut();
    } catch {
      // Local logout still proceeds if the API is unreachable.
    }
    clearAuthStorage();
    setLogoutSuccess();
    router.push('/authenticate');
  };

  return (
    <header className="sticky top-0 z-50 flex h-14 items-center gap-2 border-b border-[rgba(136,122,71,0.2)] bg-[#f5f4eb]/90 px-3 backdrop-blur-md min-[480px]:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-1">
        {!signedIn && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={t('Open menu')}
                className="grid size-10 place-items-center rounded-[10px] hover:bg-white/70 min-[820px]:hidden"
              >
                <TbMenu2 className="size-5" aria-hidden />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-[200px]">
              {GUEST_LINKS.map(({ href, label, icon: Icon }) => (
                <DropdownMenuItem key={href} asChild>
                  <Link href={href} aria-current={href === guestActive ? 'page' : undefined}>
                    <Icon className="size-4" aria-hidden />
                    {t(label)}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <Logo size="small" textClassName={signedIn ? 'max-[479px]:sr-only' : 'max-[359px]:sr-only'} />
      </div>

      {signedIn ? (
        <nav
          ref={navRef}
          aria-label={t('View mode')}
          className="relative flex shrink-0 gap-0.5 rounded-full border border-[rgba(136,122,71,0.35)] bg-[rgba(102,88,20,0.08)] p-[3px]"
        >
          {pill && (
            <span
              aria-hidden
              className="absolute inset-y-[3px] rounded-full bg-button-accent transition-[left,width] duration-200 ease-out motion-reduce:transition-none"
              style={pill}
            />
          )}
          {modes.map(({ mode: m, href, label, icon: Icon }) => (
            <Link
              key={m}
              href={href}
              data-mode={m}
              aria-current={(m === 'home' ? mode === 'home' && !onSosMap : mode !== 'home') ? 'page' : undefined}
              className={cn(PILL_LINK, 'relative max-[819px]:px-2.5 max-[479px]:px-2 aria-[current=page]:bg-transparent aria-[current=page]:hover:bg-transparent')}
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              <span className="max-[819px]:sr-only">{t(label)}</span>
            </Link>
          ))}
          <Link
            href="/maps"
            aria-label={t('SOS map')}
            aria-current={onSosMap ? 'page' : undefined}
            className={cn(PILL_LINK, 'relative max-[819px]:px-2.5 max-[479px]:px-2 text-[#c2410c] hover:bg-[#ea580c]/10 aria-[current=page]:bg-[#c2410c]')}
          >
            <TbAlertTriangle className="size-4 shrink-0" aria-hidden />
            <span className="max-[819px]:sr-only">{t('SOS map')}</span>
          </Link>
        </nav>
      ) : (
        <nav aria-label={t('Main')} className="hidden shrink-0 gap-0.5 min-[820px]:flex">
          {GUEST_LINKS.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={href === guestActive ? 'page' : undefined} className={PILL_LINK}>
              {t(label)}
            </Link>
          ))}
        </nav>
      )}

      {/* No min-w-0: when space runs out the logo side gives way, these buttons never slide under the switch. */}
      <div className="flex flex-1 items-center justify-end gap-1.5">
        {!signedIn && (
        <Link
          href="/maps"
          aria-label={t('SOS map')}
          className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#ea580c] px-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#c2410c] min-[1180px]:px-3.5"
        >
          <TbAlertTriangle className="size-[17px]" aria-hidden />
          <span className="hidden min-[1180px]:inline">{t('SOS map')}</span>
        </Link>
        )}
        {signedIn && (
          <div className="min-[820px]:hidden">
            <ActingAsControl variant="compact" />
          </div>
        )}
        {signedIn && <NotificationMenu />}
        {/* Phones: signed-in users switch language from the profile menu. */}
        <div className={cn('shrink-0', signedIn && 'max-[479px]:hidden')}>
          <LanguageSwitcher />
        </div>
        {signedIn && user ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" aria-label={t('Profile')} className="shrink-0 rounded-full">
                {/* max-w-none: with the default max-width:100% this image counts as 0 px and the group overflows left. */}
                <Image src="/profile.png" alt="" width={35} height={30} className="max-w-none" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[240px]">
              <DropdownMenuLabel className="flex min-w-0 flex-col">
                <span className="truncate">{user.name}</span>
                <span className="truncate text-xs font-normal text-muted-foreground">{user.email}</span>
              </DropdownMenuLabel>
              {user.roleId === ADMIN_ROLE_ID && (
                <DropdownMenuItem asChild>
                  <Link href="/admin">{t('Admin')}</Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem className="min-[480px]:hidden" onSelect={switchLanguage}>
                {languageLabel}
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onSelect={(e) => {
                  e.preventDefault();
                  void logout();
                }}
              >
                {t('Logout')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Link
            href="/authenticate"
            className="flex h-9 shrink-0 items-center whitespace-nowrap rounded-[8px] bg-[#665814] px-3 text-[13.5px] font-semibold text-[#f5f4eb] transition-colors hover:bg-[#887a47]"
          >
            {t('Sign in')}
          </Link>
        )}
      </div>
    </header>
  );
}
