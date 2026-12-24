import type { IBaseResponse } from "@/types/BaseResponse";

export interface ITrainingData {
  version: string;
  /** YYYY-MM-DD */
  collected_at: string;
  stats: {
    queries: number;
    articles: number;
    raw_rows: number;
    geocoded_rows: number;
    rounds: { name: string; points: number }[];
  };
  provinces: number;
  points: number;
  dump_samples: number;
  background_samples: number;
  models: { model: string; background: "random" | "matched"; auc_test: number }[];
}

export type IGetTrainingDataResponse = IBaseResponse<ITrainingData>;
