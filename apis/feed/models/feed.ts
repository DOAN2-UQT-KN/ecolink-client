import type { IBaseResponse } from "@/types/BaseResponse";

/** GET /api/v1/feed (specs/019-newsfeed/contracts/api.md). */

export type FeedFilter = "all" | "vote" | "campaign" | "report" | "done";
export type FeedOrigin = "gps" | "home";

export interface IFeedPerson {
  id: string;
  name: string;
  avatar: string | null;
}

export interface IFeedActor extends IFeedPerson {
  kind: "user" | "organization";
  verified: boolean;
}

export interface IFeedVotes {
  upvote_count: number;
  downvote_count: number;
  /** 1 up, -1 down, 0 none. */
  my_vote: number;
}

export interface IFeedPhotoPair {
  report_id: string;
  title?: string | null;
  before_urls: string[];
  after_urls: string[];
}

export interface IFeedSosPayload {
  sos_id: number;
  type: "manpower" | "hazard" | "medical";
  state: "open" | "helping" | "escalated";
  description: string | null;
  meeting_point_name: string | null;
  campaign_id: string;
  campaign_title: string;
  reporter_role: "volunteer" | "leader" | "manager" | "resident" | null;
  people_needed: number | null;
  on_the_way_count: number;
  arrived_count: number;
  my_response: "on_the_way" | "arrived" | null;
  is_mine: boolean;
  can_respond: boolean;
  phone: string | null;
  reporter: IFeedPerson | null;
}

export type CannotVoteReason = "closed" | "org_member" | "campaign_manager" | "volunteer";
export type VoteWeightReason = "reporter" | "on_site" | "nearby" | "zero_new_account" | "zero_unverified" | "zero_far";

export interface IFeedVotePayload {
  campaign_id: string;
  campaign_title: string;
  verification_id: string;
  meeting_point_id: string;
  meeting_point_name: string | null;
  window_ends_at: string;
  pairs: IFeedPhotoPair[];
  trash_points: { report_id: string; title: string | null }[];
  up_count: number;
  down_count: number;
  votes: { user: IFeedPerson | null; value: "up" | "down"; created_at: string }[];
  my_vote: { value: "up" | "down"; note: string | null; photo_url: string | null; flagged_report_ids: string[] } | null;
  can_vote: boolean;
  cannot_vote_reason: CannotVoteReason | null;
  is_reporter: boolean;
  my_weight_preview: { weight: number; reason: VoteWeightReason; distance_m: number | null } | null;
}

export interface IFeedShift {
  id: string;
  day_id: string;
  meeting_point_id: string;
  meeting_point_name: string | null;
  start_at: string;
  end_at: string;
  gather_at: string | null;
  min_volunteers: number;
  max_volunteers: number | null;
  registered_count: number;
  short_by: number;
  over_max: boolean;
  registered_by_me: boolean;
  started: boolean;
}

export interface IFeedCampaignPayload {
  campaign_id: string;
  title: string;
  title_vi: string | null;
  title_en: string | null;
  description: string | null;
  description_vi: string | null;
  description_en: string | null;
  banner: string | null;
  status: number;
  organization_id: string;
  meeting_point_count: number;
  trash_point_count: number;
  registrants: { count: number; sample: IFeedPerson[] };
  shifts: IFeedShift[];
  votes: IFeedVotes;
  saved: boolean;
}

export interface IFeedReportPayload {
  report_id: string;
  title: string | null;
  title_vi: string | null;
  title_en: string | null;
  description: string | null;
  description_vi: string | null;
  description_en: string | null;
  images: { url: string }[];
  severity_level: number | null;
  waste_types: string[];
  category: string;
  live_capture: boolean;
  status: number | null;
  step: 1 | 2 | 3 | 4;
  checking: boolean;
  rejected: boolean;
  votes: IFeedVotes;
  saved: boolean;
  is_mine: boolean;
}

export interface IFeedDonePayload {
  campaign_id: string;
  title: string;
  title_vi: string | null;
  title_en: string | null;
  pairs: IFeedPhotoPair[];
  attendee_count: number;
  waste_kg: number;
  cleaned_count: number;
  trash_point_count: number;
  attendees_sample: IFeedPerson[];
  my_contribution: { attended_shifts: number; total_shifts: number; points: number } | null;
  thanks_count: number;
  thanked_by_me: boolean;
}

export interface IFeedRiskPayload {
  cell_key: string;
  version: string;
  latitude: number;
  longitude: number;
  distance_m: number;
}

export interface IFeedMilestonePayload {
  report_id: string;
  report_title: string | null;
  points: number;
  threshold: number | null;
  expires_at: string | null;
}

interface IFeedItemBase<T extends string, P> {
  id: string;
  type: T;
  entity_id: string;
  created_at: string;
  rank_reason: string;
  distance_m: number | null;
  actor: IFeedActor | null;
  location: { address: string | null; latitude: number | null; longitude: number | null } | null;
  payload: P;
}

export type IFeedItem =
  | IFeedItemBase<"sos", IFeedSosPayload>
  | IFeedItemBase<"vote", IFeedVotePayload>
  | IFeedItemBase<"campaign", IFeedCampaignPayload>
  | IFeedItemBase<"report", IFeedReportPayload>
  | IFeedItemBase<"done", IFeedDonePayload>
  | IFeedItemBase<"risk_prompt", IFeedRiskPayload>
  | IFeedItemBase<"milestone", IFeedMilestonePayload>;

export type FeedItemOf<T extends IFeedItem["type"]> = Extract<IFeedItem, { type: T }>;

export interface IFeedPage {
  items: IFeedItem[];
  next_cursor: string | null;
  meta: { needs_location: boolean; generated_at: string };
}

export interface IGetFeedRequest {
  cursor?: string;
  filter?: FeedFilter;
  lat?: number;
  lng?: number;
  origin?: FeedOrigin;
  limit?: number;
}

export type IGetFeedResponse = IBaseResponse<IFeedPage>;
