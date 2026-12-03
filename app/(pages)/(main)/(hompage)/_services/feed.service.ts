import type { InfiniteData } from '@tanstack/react-query';

import type { FeedItemOf, IFeedItem, IFeedSosPayload, IFeedVotes, IGetFeedResponse } from '@/apis/feed/models/feed';
import type { IGetReportsResponse } from '@/apis/incident/models/getReport';
import type { IIncident } from '@/apis/incident/models/incident';
import type { ISosSummary } from '@/apis/sos/models/sos';
import { haversineMeters } from '@/libs/geo';
import { STATUS } from '@/constants/status';
import { queryClient } from '@/libs/queryClient';
import useAuthStore from '@/stores/useAuthStore';

type FeedCache = InfiniteData<IGetFeedResponse, string | undefined>;

/**
 * Optimistic update (spec FR-050): rewrites the post with `id` in every cached feed and returns how
 * to undo it when the request fails.
 */
export function patchFeedItem(id: string, patch: (item: IFeedItem) => IFeedItem): () => void {
  const snapshots = queryClient.getQueriesData<FeedCache>({ queryKey: ['feed'] });
  for (const [key, data] of snapshots) {
    if (!data?.pages) continue;
    queryClient.setQueryData<FeedCache>(key, {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        data: page.data && { ...page.data, items: page.data.items.map((item) => (item.id === id ? patch(item) : item)) },
      })),
    });
  }
  // The incident list shows the same card, keyed by report id: patch its votes/saved too.
  const lists = queryClient.getQueriesData<IGetReportsResponse>({ queryKey: ['reports'] });
  for (const [key, data] of lists) {
    const reports = data?.data?.reports;
    if (!reports) continue;
    queryClient.setQueryData<IGetReportsResponse>(key, {
      ...data,
      data: {
        ...data.data,
        reports: reports.map((r) => {
          if (r.id !== id) return r;
          const { votes, saved } = (patch(incidentToFeedReport(r)) as FeedItemOf<'report'>).payload;
          return { ...r, votes, saved };
        }),
      },
    });
  }
  return () => {
    snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data));
    lists.forEach(([key, data]) => queryClient.setQueryData(key, data));
  };
}

/** Posts of every loaded page, each once (an offset cursor may repeat a post across pages). */
export function flattenPages(data: FeedCache | undefined): IFeedItem[] {
  const seen = new Set<string>();
  const out: IFeedItem[] = [];
  for (const page of data?.pages ?? []) {
    for (const item of page.data?.items ?? []) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

/** The server toggles: pressing the side already chosen takes it back. */
export function nextVotes(votes: IFeedVotes, side: 1 | -1): IFeedVotes {
  const next = votes.my_vote === side ? 0 : side;
  const count = (v: number, s: 1 | -1) => (v === s ? 1 : 0);
  return {
    my_vote: next,
    upvote_count: votes.upvote_count - count(votes.my_vote, 1) + count(next, 1),
    downvote_count: votes.downvote_count - count(votes.my_vote, -1) + count(next, -1),
  };
}

export function formatDistance(m: number | null, locale: string): string | null {
  if (m == null) return null;
  if (m < 1000) return `${Math.round(m / 10) * 10} m`;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(m / 1000)} km`;
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
];

export function relativeTime(iso: string, locale: string, now = Date.now()): string {
  const diff = new Date(iso).getTime() - now;
  const fmt = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  for (const [unit, ms] of UNITS) {
    if (Math.abs(diff) >= ms || unit === 'minute') return fmt.format(Math.round(diff / ms), unit);
  }
  return fmt.format(0, 'minute');
}

/** Copies the detail page link (v1 sharing, spec FR-038). */
export async function copyLink(path: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(new URL(path, window.location.origin).toString());
    return true;
  } catch {
    return false;
  }
}

/** Report progress, in the words people use (spec section 8). */
export const REPORT_STEPS = ['Sent', 'Verified, waiting for a team', 'A team took it', 'Clean'] as const;

/** A live SOS from the 5 s poll, as a feed post (same fields the feed sends). */
export function sosToFeedItem(s: ISosSummary, origin: { lat: number; lng: number } | null): IFeedItem {
  const payload: IFeedSosPayload = {
    sos_id: s.id,
    type: s.type,
    state: s.state as IFeedSosPayload['state'],
    description: s.description ?? null,
    meeting_point_name: s.meeting_point_name ?? null,
    campaign_id: s.campaign_id,
    campaign_title: s.campaign_title ?? '',
    reporter_role: s.reporter_role ?? null,
    people_needed: s.people_needed,
    on_the_way_count: s.on_the_way_count,
    arrived_count: s.arrived_count,
    my_response: s.my_response,
    is_mine: s.is_mine,
    can_respond:
      s.type !== 'hazard' && (s.state === 'open' || s.state === 'helping') && !s.is_mine && s.my_response == null,
    phone: s.phone ?? null,
    reporter: s.reporter ?? null,
  };
  return {
    id: `sos:${s.id}`,
    type: 'sos',
    entity_id: String(s.id),
    created_at: s.created_at,
    rank_reason: '1:sos_3km',
    distance_m: origin ? Math.round(haversineMeters(origin, { lat: s.latitude, lng: s.longitude })) : null,
    actor: null,
    location: { address: s.meeting_point_name ?? null, latitude: s.latitude, longitude: s.longitude },
    payload,
  };
}


/** Mirrors the server's `reportStep` (incident-service feed.presenter) so the list shows the same progress. */
function reportStep(status: number | null): Pick<FeedItemOf<'report'>['payload'], 'step' | 'checking' | 'rejected'> {
  if (status === STATUS.PENDING || status === STATUS.INREVIEW) return { step: 1, checking: true, rejected: false };
  if (status === STATUS.INACTIVE) return { step: 1, checking: false, rejected: true };
  if (status === STATUS.TODO) return { step: 2, checking: false, rejected: false };
  if (status === STATUS.IN_PROGRESS) return { step: 3, checking: false, rejected: false };
  if (status === STATUS.COMPLETED) return { step: 4, checking: false, rejected: false };
  return { step: 1, checking: false, rejected: false };
}

/** A report from the incident list/search, as the feed report post (so both lists share ReportPost). */
export function incidentToFeedReport(i: IIncident): FeedItemOf<'report'> {
  const images = i.image_urls ?? i.media_files?.map((m) => m.url) ?? [];
  return {
    id: i.id,
    type: 'report',
    entity_id: i.id,
    created_at: i.created_at,
    rank_reason: '',
    distance_m: null,
    actor: i.user ? { id: i.user.id, name: i.user.name, avatar: i.user.avatar, kind: 'user', verified: false } : null,
    location: { address: i.detail_address ?? null, latitude: i.latitude, longitude: i.longitude },
    payload: {
      report_id: i.id,
      title: i.title,
      title_vi: i.title_vi ?? null,
      title_en: i.title_en ?? null,
      description: i.description,
      description_vi: i.description_vi ?? null,
      description_en: i.description_en ?? null,
      images: images.map((url) => ({ url })),
      severity_level: i.severity_level,
      waste_types: i.waste_types ?? [],
      category: i.category ?? 'OTHER',
      live_capture: false,
      status: i.status,
      ...reportStep(i.status),
      votes: { upvote_count: i.votes?.upvote_count ?? 0, downvote_count: i.votes?.downvote_count ?? 0, my_vote: i.votes?.my_vote ?? 0 },
      saved: i.saved ?? false,
      is_mine: !!i.user_id && i.user_id === useAuthStore.getState().user?.id,
    },
  };
}
