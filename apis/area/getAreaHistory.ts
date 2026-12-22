import requestApi from "@/utils/requestApi";
import type {
  AreaHistoryPeriod,
  IGetAreaHistoryResponse,
} from "@/apis/area/models/area";
import { useGet, UseGetOptions } from "@/hooks/reactQuery";

export const getAreaHistory = async (
  areaId: string,
  months: AreaHistoryPeriod,
): Promise<IGetAreaHistoryResponse> => {
  return await requestApi.get<IGetAreaHistoryResponse>(
    `/api/v1/admin/areas/${areaId}/history`,
    { months },
  );
};

export const useGetAreaHistory = (
  areaId: string,
  months: AreaHistoryPeriod,
  options?: Omit<UseGetOptions<IGetAreaHistoryResponse>, "queryKey" | "queryFn">,
) => {
  return useGet({
    queryKey: ["admin-areas", areaId, "history", months],
    queryFn: () => getAreaHistory(areaId, months),
    staleTime: 0,
    ...options,
  });
};
