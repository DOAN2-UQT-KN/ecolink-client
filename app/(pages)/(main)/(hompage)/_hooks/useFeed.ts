import { useGetFeedHead, useGetFeedInfinite } from '@/apis/feed/getFeed';
import type { FeedFilter, IFeedItem } from '@/apis/feed/models/feed';
import { useSosList } from '@/apis/sos/getSos';
import { flattenPages, sosToFeedItem } from '../_services/feed.service';
import type { FeedLocation } from './useFeedLocation';

const SOS_POLL_MS = 5_000;
const HEAD_POLL_MS = 60_000;
const SOS_RADIUS_M = 3_000;

/**
 * The feed's posts: pages from the server, with the SOS cards replaced by the 5 s SOS poll (same
 * refresh as the SOS map), and how many new posts arrived at the top since it loaded.
 */
export function useFeed(filter: FeedFilter, location: FeedLocation) {
  const req = { filter, lat: location.lat, lng: location.lng, origin: location.origin };
  const query = useGetFeedInfinite(req, { enabled: location.ready });
  const hasOrigin = location.lat != null && location.lng != null;
  const origin = hasOrigin ? { lat: location.lat as number, lng: location.lng as number } : null;

  const sos = useSosList(
    { latitude: location.lat, longitude: location.lng, max_distance: SOS_RADIUS_M },
    { enabled: location.ready && hasOrigin, refetchInterval: SOS_POLL_MS },
  );
  const head = useGetFeedHead(req, { enabled: query.isSuccess, refetchInterval: HEAD_POLL_MS });

  const loaded = flattenPages(query.data);
  const liveSos = sos.data?.data?.items.map((s) => sosToFeedItem(s, origin));
  const items: IFeedItem[] = liveSos
    ? [...liveSos, ...loaded.filter((i) => i.type !== 'sos')]
    : loaded;

  const known = new Set(loaded.map((i) => i.id));
  const fresh = (head.data?.data?.items ?? []).filter((i) => i.type !== 'sos' && !known.has(i.id)).length;

  return {
    items,
    needsLocation: query.data?.pages[0]?.data?.meta.needs_location ?? false,
    newCount: query.isFetching ? 0 : fresh,
    isLoading: !location.ready || query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    fetchNextPage: query.fetchNextPage,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
  };
}
