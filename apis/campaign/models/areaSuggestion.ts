import type { IBaseResponse } from "@/types/BaseResponse";

/** Tier of the dumpsite-risk forecast; never shown as a number or a percentage. */
export type RiskLevel = "high" | "medium" | "low";

export type SuggestedAction =
  | "PRIORITIZE_CAMPAIGN"
  | "HANDLE_EXISTING"
  | "MONITOR_RECONTAMINATION"
  | "INVITE_VERIFICATION"
  | "KEEP_MONITORING";

export interface IAreaSuggestion {
  cell_key: string;
  center_lat: number;
  center_lng: number;
  distance_km: number;
  risk_level: RiskLevel | null;
  free_report_count: number;
  max_severity: number | null;
  waiting_since: string | null;
  report_ids: string[];
  last_cleaned_at: string | null;
  suggested_action: SuggestedAction;
  score: number;
  /** Absent from a server that predates operating areas. */
  in_operating_area: boolean;
}

/** Query keys are camelCase: the service converts bodies, not query strings. */
export interface IGetAreaSuggestionsRequest {
  organizationId: string;
  latitude: number;
  longitude: number;
  radiusKm?: number;
  limit?: number;
  campaignId?: string;
}

export type IGetAreaSuggestionsResponse = IBaseResponse<{
  model_version: string | null;
  grid_size_m: number;
  radius_km: number;
  areas: IAreaSuggestion[];
}>;

export interface IRecordAreaSuggestionRequest {
  campaignId: string;
  cell_key: string;
}

export type IRecordAreaSuggestionResponse = IBaseResponse<{ recorded: boolean }>;
