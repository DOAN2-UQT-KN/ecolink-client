import requestApi from "@/utils/requestApi";
import type {
  AreaHistoryPeriod,
  IGetAreaCleanupsResponse,
} from "@/apis/area/models/area";
import { useGetInfinite } from "@/hooks/reactQuery";

export const getAreaCleanups = async (
  areaId: string,
  months: AreaHistoryPeriod,
  cursor?: string,
): Promise<IGetAreaCleanupsResponse> => {
  return await requestApi.get<IGetAreaCleanupsResponse>(
    `/api/v1/admin/areas/${areaId}/cleanups`,
    { months, cursor },
  );
};

export const useGetAreaCleanups = (areaId: string, months: AreaHistoryPeriod) => {
  return useGetInfinite({
    queryKey: ["admin-areas", areaId, "cleanups", months],
    queryFn: (cursor) => getAreaCleanups(areaId, months, cursor),
    nextCursor: (page) => page.data?.next_cursor ?? undefined,
    staleTime: 0,
  });
};
