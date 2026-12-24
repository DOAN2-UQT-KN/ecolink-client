import requestApi from "@/utils/requestApi";
import { useGet, useGetInfinite } from "@/hooks/reactQuery";
import type { FeedFilter, IGetFeedRequest, IGetFeedResponse } from "./models/feed";

const url = "/api/v1/feed";

export const getFeed = async (req: IGetFeedRequest): Promise<IGetFeedResponse> =>
  requestApi.get<IGetFeedResponse>(url, req);

export const feedQueryKey = (filter: FeedFilter, lat?: number, lng?: number) => ["feed", filter, lat ?? null, lng ?? null];

/** Infinite feed; each page is fetched with the previous page's `next_cursor`. */
export const useGetFeedInfinite = (req: Omit<IGetFeedRequest, "cursor">, options?: { enabled?: boolean }) =>
  useGetInfinite<IGetFeedResponse>({
    queryKey: feedQueryKey(req.filter ?? "all", req.lat, req.lng),
    queryFn: (cursor) => getFeed({ ...req, cursor }),
    nextCursor: (page) => page.data?.next_cursor ?? undefined,
    ...options,
  });

/** First page only, polled to count posts that arrived since the list was loaded. */
export const useGetFeedHead = (req: Omit<IGetFeedRequest, "cursor">, options?: { enabled?: boolean; refetchInterval?: number }) =>
  useGet<IGetFeedResponse>({
    queryKey: ["feed-head", req.filter ?? "all", req.lat ?? null, req.lng ?? null],
    queryFn: () => getFeed(req),
    refetchIntervalInBackground: false,
    ...options,
  });
