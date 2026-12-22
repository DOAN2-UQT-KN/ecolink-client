import { useTranslation } from 'react-i18next';
import { TbChevronDown, TbRefresh } from 'react-icons/tb';

import Image from '@/components/ui/AppImage';
import { useActingIdentity } from '@/hooks/useActingIdentity';
import { usePathname, useRouter } from '@/libs/router';
import { cn } from '@/libs/utils';
import useAuthStore from '@/stores/useAuthStore';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../shared/DropdownMenu';
import { getNavMode, ORG_HUB_TABS } from './navConfig';

const MYSELF = 'myself';

function Avatar({ src, name, className }: { src?: string | null; name: string; className?: string }) {
  const base = cn('shrink-0 rounded-full border border-[rgba(136,122,71,0.35)] object-cover', className);
  return src ? (
    <Image src={src} alt="" className={base} />
  ) : (
    <span aria-hidden className={cn(base, 'grid place-items-center bg-button-accent/10 text-xs font-semibold uppercase text-button-accent')}>
      {name.trim().charAt(0)}
    </span>
  );
}

/** "Acting as" picker: Myself or an owned organization. Hidden for users who own none. */
export function ActingAsControl({ variant }: { variant: 'sidebar' | 'compact' }) {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const { owned, active, activeId, setActiveId, isError, refetch } = useActingIdentity();

  if (!user || (owned.length === 0 && !isError)) return null;

  const name = active ? active.name : user.name;
  const src = active ? active.logo_url : user.avatar;

  // In a hub the URL decides the identity (plan D3), so there we navigate and let the hub sync the store.
  const onSelect = (value: string) => {
    const org = owned.find((o) => o.id === value) ?? null;
    const mode = getNavMode(pathname);
    if (mode === 'home') return setActiveId(org?.id ?? null);
    if (!org) {
      setActiveId(null);
      return router.push('/profile/account');
    }
    const seg = pathname.split('/')[4] as (typeof ORG_HUB_TABS)[number];
    const tab = mode === 'org' && ORG_HUB_TABS.includes(seg) ? seg : 'info';
    router.push(`/organizations/${encodeURIComponent(org.slug)}/manage/${tab}`);
  };

  const sidebar = variant === 'sidebar';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t('Acting as {{name}}', { name })}
          title={name}
          className={cn(
            'group flex min-w-0 items-center rounded-[8px] text-foreground/75 transition-[padding,color,background-color] duration-250 ease-out motion-reduce:transition-none hover:bg-button-accent/5 hover:text-button-accent focus-visible:bg-button-accent/5 focus-visible:text-button-accent data-[state=open]:bg-button-accent/10 data-[state=open]:text-button-accent',
            sidebar ? 'w-full gap-3 px-3 py-2 rail:px-4' : 'shrink-0 gap-1 p-1',
          )}
        >
          <Avatar src={src} name={name} className="size-8" />
          {sidebar && (
            <span className="flex min-w-0 flex-1 flex-col overflow-hidden whitespace-nowrap text-left transition-opacity duration-250 ease-out rail:opacity-0 motion-reduce:transition-none">
              <span className="text-xs text-muted-foreground">{t('Acting as')}</span>
              <span className="truncate text-sm font-semibold !font-display-2">{name}</span>
            </span>
          )}
          <TbChevronDown
            aria-hidden
            className={cn(
              'size-4 shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none',
              sidebar ? 'rail:hidden' : 'max-[479px]:hidden',
            )}
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={sidebar ? 'start' : 'end'} side={sidebar ? 'top' : 'bottom'} className="w-[260px]">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">{t('Acting as')}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={active?.id ?? MYSELF} onValueChange={onSelect}>
          <DropdownMenuRadioItem value={MYSELF}>
            <Avatar src={user.avatar} name={user.name} className="size-6" />
            <span className="truncate">{t('Myself')}</span>
          </DropdownMenuRadioItem>
          {owned.length > 0 && <DropdownMenuSeparator />}
          <div className="max-h-80 overflow-y-auto">
            {owned.map((org) => (
              <DropdownMenuRadioItem key={org.id} value={org.id} title={org.name}>
                <Avatar src={org.logo_url} name={org.name} className="size-6" />
                <span className="truncate">{org.name}</span>
              </DropdownMenuRadioItem>
            ))}
          </div>
        </DropdownMenuRadioGroup>
        {isError && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault();
                void refetch();
              }}
            >
              <TbRefresh aria-hidden />
              {t('Retry')}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default ActingAsControl;
