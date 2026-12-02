import { useTranslation } from 'react-i18next';
import { TbMapPin, TbMoodEmpty, TbWifiOff } from 'react-icons/tb';

import { Button } from '@/components/client/shared/Button';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from '@/libs/router';
import { postCardClass } from './PostShell';

export function FeedSkeleton() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label={t('Loading the feed')}>
      {[0, 1, 2].map((i) => (
        <div key={i} className={postCardClass}>
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
          <Skeleton className="aspect-[4/3] w-full rounded-lg" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function EmptyFeed() {
  const { t } = useTranslation();
  return (
    <div className={`${postCardClass} items-center py-8 text-center`}>
      <TbMoodEmpty className="size-10 text-[#887a47]" aria-hidden />
      <p className="font-display-4 font-semibold">{t('Nothing near you yet. Report the first trash point')}</p>
      <Link href="/incidents/create" className="btn btn-green btn-medium btn-enabled">
        {t('Report a trash point')}
      </Link>
    </div>
  );
}

export function FeedError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <div role="alert" className={`${postCardClass} items-center py-8 text-center`}>
      <TbWifiOff className="size-10 text-[#887a47]" aria-hidden />
      <p className="font-display-4 font-semibold">{t('Could not load the feed')}</p>
      <Button type="button" size="medium" variant="outlined-brown" onClick={onRetry}>
        {t('Try again')}
      </Button>
    </div>
  );
}

/** No GPS and no home location: newest posts city-wide, and a way to set one (FR-015). */
export function LocationPrompt() {
  const { t } = useTranslation();
  return (
    <div className={`${postCardClass} flex-row items-center gap-3`}>
      <TbMapPin className="size-8 shrink-0 text-[#887a47]" aria-hidden />
      <p className="flex-1 text-sm">{t('Showing the newest posts in the city. Set your location to see what is near you.')}</p>
      <Link href="/profile/account" className="text-sm font-medium text-button-accent underline">
        {t('Set location')}
      </Link>
    </div>
  );
}
