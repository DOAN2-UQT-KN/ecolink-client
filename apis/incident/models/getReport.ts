import { IIncident } from "./incident";
import { SortBy, SortOrder } from "./incident";
import { IPaginationResponse } from "@/types/PaginationResponse";

export interface IGetReportsRequest {
  search?: string;
  status?: number;
  statuses?: number[];
  waste_type?: string;
  condition?: string;
  severity_level?: number;
  latitude?: number;
  longitude?: number;
  max_distance?: number;
  sort_by?: SortBy;
  sort_order?: SortOrder;
  page?: number;
  limit?: number;
  /** Admin only (specs/008): moderation queue filter, sorted by risk; the server ignores it for others. */
  moderation?: "REVIEW" | "REJECT";
  /** Admin only: narrow to one area (specs/028). */
  area_id?: string;
  area_view?: string;
  month?: string;
}

export type IGetReportsResponse = IPaginationResponse<IIncident[], "reports">;
