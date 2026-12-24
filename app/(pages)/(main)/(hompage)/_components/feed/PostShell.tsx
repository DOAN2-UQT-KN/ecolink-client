import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { RiVerifiedBadgeFill } from 'react-icons/ri';

import type { IFeedActor, IFeedItem } from '@/apis/feed/models/feed';
import AppImage from '@/components/ui/AppImage';
import { cn } from '@/libs/utils';
import { formatDistance, relativeTime } from '../../_services/feed.service';

export const postCardClass =
  'flex flex-col gap-3 rounded-[10px] border border-[rgba(136,122,71,0.35)] bg-white/80 p-4 shadow-sm';

function Avatar({ actor }: { actor: IFeedActor }) {
  const shape = actor.kind === 'organization' ? 'rounded-lg' : 'rounded-full';
  if (actor.avatar) {
    return <AppImage src={actor.avatar} alt="" className={cn('size-10 shrink-0 object-cover', shape)} />;
  }
  return (
    <span
      aria-hidden
      className={cn('grid size-10 shrink-0 place-items-center bg-[#c5d89d]/50 text-sm font-semibold text-[#665814]', shape)}
    >
      {actor.name.slice(0, 2).toUpperCase()}
    </span>
  );
}

/** Who did what, where, how far and when (spec section 4, post header). */
export function PostHeader({ item, action }: { item: IFeedItem; action: string }) {
  const { t, i18n } = useTranslation();
  const distance = formatDistance(item.distance_m, i18n.language);
  const meta = [item.location?.address, distance, relativeTime(item.created_at, i18n.language)].filter(Boolean);
  return (
    <div className="flex items-start gap-3">
      {item.actor && <Avatar actor={item.actor} />}
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug">
          {item.actor && <span className="font-semibold">{item.actor.name}</span>}
          {item.actor?.verified && (
            <RiVerifiedBadgeFill className="ml-1 inline size-4 text-sky-500" aria-label={t('Verified organization')} />
          )}{' '}
          <span className="text-foreground-secondary">{action}</span>
        </p>
        <p className="truncate text-xs text-foreground-tertiary">{meta.join(' · ')}</p>
      </div>
    </div>
  );
}

export function PostCard({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  return (
    <article aria-label={label} className={cn(postCardClass, className)}>
      {children}
    </article>
  );
}
