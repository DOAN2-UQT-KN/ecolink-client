import { useTranslation } from 'react-i18next';

import type { FeedFilter } from '@/apis/feed/models/feed';
import { cn } from '@/libs/utils';

export const FEED_FILTERS: { value: FeedFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'vote', label: 'Needs your vote' },
  { value: 'campaign', label: 'Join a cleanup' },
  { value: 'report', label: 'New trash points' },
  { value: 'done', label: 'Cleaned' },
];

export function FeedFilters({ value, onChange }: { value: FeedFilter; onChange: (v: FeedFilter) => void }) {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t('Filter the feed')} className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
      {FEED_FILTERS.map((f) => (
        <button
          key={f.value}
          type="button"
          aria-pressed={value === f.value}
          onClick={() => onChange(f.value)}
          className={cn(
            'shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium',
            value === f.value
              ? 'border-[#665814] bg-[#665814] text-white'
              : 'border-[rgba(136,122,71,0.4)] bg-white/80 text-foreground-secondary hover:bg-[#c5d89d]/30',
          )}
        >
          {t(f.label)}
        </button>
      ))}
    </div>
  );
}
