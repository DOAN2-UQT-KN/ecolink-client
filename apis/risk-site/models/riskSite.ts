import type { IBaseResponse } from "@/types/BaseResponse";

export type RiskVerdict = "yes" | "no";

/** Rank of a cell inside its model run. Never shown as a number or a percentage. */
export type RiskTier = "high" | "medium" | "low";

/** What people found in a cell (server rule: one "none" alone never makes it clean). */
export type CellVerdictStatus = "has_trash" | "no_trash" | "disputed" | "unconfirmed";

export interface IVoteRiskSiteRequest {
  cell_key: string;
  version: string;
  verdict: RiskVerdict;
  /** Where the user stands, only when they shared it. */
  observer_lat?: number;
  observer_lng?: number;
}

export type IVoteRiskSiteResponse = IBaseResponse<{
  cell_key: string;
  version: string;
  verdict: RiskVerdict;
}>;

/** A high-risk cell on the map. */
export interface IRiskCell {
  cell_key: string;
  latitude: number;
  longitude: number;
  tier: RiskTier;
  my_verdict: RiskVerdict | null;
}

export type IGetRiskCellsResponse = IBaseResponse<{
  version: string | null;
  grid_size_m: number | null;
  items: IRiskCell[];
}>;

/** A cell to ask the user about near them (same card whatever its tier). */
export interface IRiskPrompt {
  cell_key: string;
  version: string;
  latitude: number;
  longitude: number;
  distance_m: number;
}

export interface IGetNearRiskCellsRequest {
  lat: number;
  lng: number;
  radius_m?: number;
}

export type IGetNearRiskCellsResponse = IBaseResponse<{ items: IRiskPrompt[] }>;

export interface IRiskSiteRow {
  /** null for answers given on the old static snapshot. */
  version: string | null;
  cell_key: string;
  address: string | null;
  latitude: number;
  longitude: number;
  /** Raw model score, admins only. */
  risk: number | null;
  prompted_tier: RiskTier | null;
  yes_count: number;
  no_count: number;
  report_count: number;
  status: CellVerdictStatus;
  last_voted_at: string;
}

export interface IGetRiskSitesRequest {
  page: number;
  limit: number;
}

export type IGetRiskSitesResponse = IBaseResponse<{
  items: IRiskSiteRow[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}>;
