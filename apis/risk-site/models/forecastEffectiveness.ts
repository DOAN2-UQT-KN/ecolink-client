import type { IBaseResponse } from "@/types/BaseResponse";

export type ForecastLevel = "high" | "medium" | "low";

export interface IForecastRun {
  version: string;
  published_at: string;
  /** The next forecast's publication; null for the latest. */
  published_until: string | null;
  is_active: boolean;
}

export interface IForecastShareGroup {
  record_count: number;
  /** high, medium, low. `share` is a fraction, null when `record_count` is under `min_records`. */
  levels: Array<{ level: ForecastLevel; count: number; share: number | null }>;
}

export interface IForecastAnswer {
  level: ForecastLevel;
  record_count: number;
  trash_count: number;
  /** Null when this level's `record_count` is under `min_records`. */
  share: number | null;
}

/** With no published run: `runs` is empty and `version` and the three groups are null. */
export type IGetForecastEffectivenessResponse = IBaseResponse<{
  runs: IForecastRun[];
  version: string | null;
  min_records: number;
  reports: IForecastShareGroup | null;
  spots: IForecastShareGroup | null;
  answers: IForecastAnswer[] | null;
}>;
