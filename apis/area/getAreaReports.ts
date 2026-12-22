import requestApi from "@/utils/requestApi";
import type {
  IAreaPageRequest,
  IGetAreaReportsResponse,
} from "@/apis/area/models/area";
import { useGet, UseGetOptions } from "@/hooks/reactQuery";

export const getAreaReports = async (
  areaId: string,
  req: IAreaPageRequest,
): Promise<IGetAreaReportsResponse> => {
  return await requestApi.get<IGetAreaReportsResponse>(
    `/api/v1/admin/areas/${areaId}/reports`,
    req,
  );
};

export const useGetAreaReports = (
  areaId: string,
  req: IAreaPageRequest,
  options?: Omit<UseGetOptions<IGetAreaReportsResponse>, "queryKey" | "queryFn">,
) => {
  return useGet({
    queryKey: ["admin-areas", areaId, "reports", req],
    queryFn: () => getAreaReports(areaId, req),
    staleTime: 0,
    ...options,
  });
};
