import { useTranslation } from 'react-i18next';

import type { FeedItemOf } from '@/apis/feed/models/feed';
import { Link } from '@/libs/router';
import { formattedDate } from '@/utils/formattedDate';
import { PostCard } from './PostShell';

/** Points just earned by a report of the viewer (spec 4.7); only they see it. */
export function MilestonePost({ item }: { item: FeedItemOf<'milestone'> }) {
  const { t } = useTranslation();
  const p = item.payload;
  return (
    <PostCard label={t('Green points earned')} className="items-center text-center">
      <span className="font-display-8 font-semibold text-[#6d7b36]">+{p.points}</span>
      <p className="text-sm">
        {t('Your report "{{title}}" just reached {{n}} people who also saw it', {
          title: p.report_title ?? t('Trash point'),
          n: p.threshold ?? 0,
        })}
      </p>
      {p.expires_at && (
        <p className="text-xs text-foreground-tertiary">{t('Use them by {{date}}', { date: formattedDate(p.expires_at) })}</p>
      )}
      <Link href="/profile/points" className="text-sm text-button-accent underline">
        {t('Green points wallet')}
      </Link>
    </PostCard>
  );
}
