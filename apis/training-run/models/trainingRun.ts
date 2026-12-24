import type { IBaseResponse } from "@/types/BaseResponse";

export interface ITrainingRun {
  id: string;
  status: "queued" | "running" | "succeeded" | "failed";
  dataset_version: string;
  best_model: string | null;
  params: string | null;
  metrics: { model: string; auc_val: number; auc_test: number }[] | null;
  /** Null when the risk map was not rescored with this run. */
  model_version: string | null;
  is_active: boolean;
  error: string | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
}

export type IGetTrainingRunsResponse = IBaseResponse<{
  /** False when the server cannot start a run. */
  configured: boolean;
  /** Newest first, at most 10. */
  items: ITrainingRun[];
}>;

export type ITrainingRunResponse = IBaseResponse<ITrainingRun>;
