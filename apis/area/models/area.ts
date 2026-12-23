import type { QueryError } from "@/hooks/reactQuery";
import type { IBaseResponse } from "@/types/BaseResponse";

export type AreaRiskLevel = "high" | "medium" | "low" | "none";

export type AreaSuggestion =
  | "TRACK_PROGRESS"
  | "INVITE_ORGANIZATIONS"
  | "REQUEST_VERIFICATION"
  | "CLEAR_BACKLOG"
  | "NO_ACTION";

/** A ward an organization works in, or can choose. */
export interface OperatingArea {
  id: number;
  name: string;
}

export type IGetOperatingAreaOptionsResponse = IBaseResponse<{ items: OperatingArea[] }>;

export interface IAreaCounts {
  awaiting_moderation_count: number;
  approved_report_count: number;
  unhandled_count: number;
  upcoming_campaign_count: number;
}

export interface IArea extends IAreaCounts {
  id: number;
  name: string;
  risk_level: AreaRiskLevel;
  suggestion: AreaSuggestion;
  /** Upcoming campaigns split by status; absent means unknown. */
  campaigns_by_status?: Array<{ status: number; count: number }>;
}

export type IGetAreasResponse = IBaseResponse<{
  forecast: { version: string; published_at: string | null } | null;
  /** Complete and already sorted by the server. */
  items: IArea[];
  outside: IAreaCounts;
}>;

export interface IAreaPageRequest {
  page: number;
  limit: number;
}

export interface IAreaOrganization {
  id: string;
  name: string;
  logo_url: string | null;
  contact_email: string | null;
  /** This area is one of its operating areas. */
  registered: boolean;
  /** Border to border to its nearest operating area; 0 when registered or bordering, null without areas. */
  distance_km: number | null;
  /** This area first when registered, then by name. */
  operating_areas: OperatingArea[];
  /** Support requests received in the last 7 days, all areas. */
  recent_request_count: number;
  /** Both set only while this area's 7-day wait is running; the row cannot then be selected. */
  last_asked_at: string | null;
  next_allowed_at: string | null;
}

export type IGetAreaOrganizationsResponse = IBaseResponse<{
  items: IAreaOrganization[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}>;

export interface ICreateSupportRequestRequest {
  areaId: string;
  organization_ids: string[];
  note?: string;
}

export type SupportSkipReason = "ALREADY_ASKED" | "NOT_ELIGIBLE";

export interface ISupportSkipped {
  organization_id: string;
  reason: SupportSkipReason;
  next_allowed_at?: string | null;
}

export type ICreateSupportRequestResponse = IBaseResponse<{
  sent: Array<{ id: string; organization_id: string; organization_name: string }>;
  skipped: ISupportSkipped[];
}>;

/** Body of the 409 `AREA_SUPPORT_NOT_SENT` (nothing was sent). */
export interface ISupportNotSentError extends QueryError {
  skipped?: ISupportSkipped[];
}

export interface ISupportRequest {
  id: string;
  organization_id: string;
  organization_name: string;
  organization_logo_url: string | null;
  organization_contact_email: string | null;
  /** Null when identity does not answer or does not know the user. */
  sent_by_name: string | null;
  note: string | null;
  approved_report_count: number;
  created_at: string;
}

export type IGetSupportRequestsResponse = IBaseResponse<{
  items: ISupportRequest[];
  next_cursor: string | null;
}>;

export type VerificationBlockedReason = "NO_FORECAST" | "NO_SPOT_LEFT" | "COOLDOWN";

/** Residents are only ever counts: no ids, names or positions. */
export interface IVerificationInvitation {
  created_at: string;
  /** Null when identity does not answer or does not know the user. */
  sent_by_name: string | null;
  forecast_version: string;
  spot_count: number;
  notified_count: number;
  skipped_count: number;
}

export type IGetAreaVerificationResponse = IBaseResponse<{
  forecast_version: string | null;
  high_spot_count: number;
  has_trash_count: number;
  no_trash_count: number;
  disputed_count: number;
  /** Spots left to verify: what an invitation would include. */
  unanswered_count: number;
  blocked_reason: VerificationBlockedReason | null;
  /** Set whenever a wait is running, also under another blocked reason. */
  next_allowed_at: string | null;
  last_invitation: IVerificationInvitation | null;
}>;

export type ICreateVerificationInvitationResponse = IBaseResponse<{
  spot_count: number;
  notified_count: number;
  skipped_count: number;
  /** Null when `notified_count` is 0: no wait starts. */
  next_allowed_at: string | null;
}>;

export type AreaHistoryPeriod = 3 | 6 | 12 | 24;

export type IGetAreaHistoryResponse = IBaseResponse<{
  from: string;
  to: string;
  total_reports: number;
  total_cleanups: number;
  /** Oldest first, zero-filled; `month` is `YYYY-MM`. */
  months: Array<{ month: string; report_count: number; cleanup_count: number }>;
}>;

export type CleanupOutcome = "cleaned" | "partial";

/** `outcome` and `report_count` cover only this area's part of the shift. */
export interface IAreaCleanup {
  campaign_id: string;
  campaign_title: string | null;
  shift_id: string;
  cleaned_at: string;
  outcome: CleanupOutcome;
  report_count: number;
}

export type IGetAreaCleanupsResponse = IBaseResponse<{
  items: IAreaCleanup[];
  next_cursor: string | null;
}>;
