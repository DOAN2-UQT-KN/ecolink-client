import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { FeedFilter, IFeedItem } from '@/apis/feed/models/feed';
import { usePathname, useRouter, useSearchParams } from '@/libs/router';
import { useFeed } from '../../_hooks/useFeed';
import { useFeedLocation } from '../../_hooks/useFeedLocation';
import { useInfiniteSentinel } from '../../_hooks/useInfiniteSentinel';
import { usePullToRefresh } from '../../_hooks/usePullToRefresh';
import { CampaignPost } from './CampaignPost';
import { DonePost } from './DonePost';
import { FeedComposer } from './FeedComposer';
import { FEED_FILTERS, FeedFilters } from './FeedFilters';
import { FeedRightRail } from './FeedRightRail';
import { EmptyFeed, FeedError, FeedSkeleton, LocationPrompt } from './FeedStates';
import { MilestonePost } from './MilestonePost';
import { ReportPost } from './ReportPost';
import { RiskPromptPost } from './RiskPromptPost';
import { SosPost } from './SosPost';
import { VotePost } from './VotePost';

const HINT_KEY = 'ecolink-feed-slider-hint';

function Post({ item, hint }: { item: IFeedItem; hint: boolean }) {
  switch (item.type) {
    case 'sos':
      return <SosPost item={item} />;
    case 'vote':
      return <VotePost item={item} hint={hint} />;
    case 'campaign':
      return <CampaignPost item={item} />;
    case 'report':
      return <ReportPost item={item} />;
    case 'done':
      return <DonePost item={item} hint={hint} />;
    case 'risk_prompt':
      return <RiskPromptPost item={item} />;
    case 'milestone':
      return <MilestonePost item={item} />;
  }
}

/** Bảng tin (specs/019): the home page once signed in. */
export function FeedView() {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const param = searchParams.get('filter') as FeedFilter | null;
  const filter: FeedFilter = param && FEED_FILTERS.some((f) => f.value === param) ? param : 'all';
  const location = useFeedLocation();
  const feed = useFeed(filter, location);
  // The first slider wiggles once, the first time the feed is opened on this device.
  const [hint] = useState(() => typeof window !== 'undefined' && !window.localStorage.getItem(HINT_KEY));
  const sentinel = useInfiniteSentinel(() => void feed.fetchNextPage(), Boolean(feed.hasNextPage) && !feed.isFetchingNextPage);
  usePullToRefresh(() => void feed.refetch());

  const setFilter = (next: FeedFilter) =>
    router.replace(next === 'all' ? pathname : `${pathname}?filter=${next}`, { scroll: false });

  const ordered = useMemo(() => {
    const sos = feed.items.filter((i) => i.type === 'sos');
    const rest = feed.items.filter((i) => i.type !== 'sos');
    return [...sos, ...rest];
  }, [feed.items]);
  const hintId = hint ? ordered.find((i) => i.type === 'vote' || i.type === 'done')?.id : undefined;
  useEffect(() => {
    if (hintId) window.localStorage.setItem(HINT_KEY, '1');
  }, [hintId]);

  return (
    <div className="mx-auto grid w-full max-w-[1196px] grid-cols-1 gap-6 min-[1180px]:grid-cols-[minmax(360px,600px)_minmax(240px,300px)]">
      <section className="mx-auto flex w-full max-w-[600px] flex-col gap-4" aria-label={t('Feed')}>
        <h2 className="sr-only">{t('Feed')}</h2>
        <FeedComposer />
        <FeedFilters value={filter} onChange={setFilter} />
        {feed.newCount > 0 && (
          <button
            type="button"
            onClick={() => {
              void feed.refetch();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="sticky top-[72px] z-10 mx-auto rounded-full bg-[#665814] px-4 py-1.5 text-sm font-medium text-white shadow"
          >
            {t('{{n}} new posts', { n: feed.newCount })}
          </button>
        )}
        {feed.needsLocation && <LocationPrompt />}
        {feed.isLoading ? (
          <FeedSkeleton />
        ) : feed.isError ? (
          <FeedError onRetry={() => void feed.refetch()} />
        ) : ordered.length === 0 ? (
          <EmptyFeed />
        ) : (
          <ul className="flex flex-col gap-4">
            {ordered.map((item) => (
              <li key={item.id}>
                <Post item={item} hint={item.id === hintId} />
              </li>
            ))}
          </ul>
        )}
        <div ref={sentinel} aria-hidden />
        {feed.isFetchingNextPage && <FeedSkeleton />}
      </section>
      <FeedRightRail items={feed.items} />
    </div>
  );
}
