import requestApi from "@/utils/requestApi";
import type { IGetTrainingRunsResponse } from "@/apis/training-run/models/trainingRun";
import { useGet } from "@/hooks/reactQuery";

const url = "/api/v1/admin/training-runs";
const POLL_MS = 10_000;

export const getTrainingRuns = async (): Promise<IGetTrainingRunsResponse> => {
  return await requestApi.get<IGetTrainingRunsResponse>(url);
};

/** Polls only while the newest run is queued or running. */
export const useGetTrainingRuns = () => {
  return useGet({
    queryKey: ["training-runs"],
    queryFn: getTrainingRuns,
    refetchInterval: (query) => {
      const status = query.state.data?.data.items[0]?.status;
      return status === "queued" || status === "running" ? POLL_MS : false;
    },
  });
};
