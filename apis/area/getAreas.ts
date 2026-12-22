import requestApi from "@/utils/requestApi";
import type { IGetAreasResponse } from "@/apis/area/models/area";
import { useGet, UseGetOptions } from "@/hooks/reactQuery";

const url = "/api/v1/admin/areas";

export const getAreas = async (): Promise<IGetAreasResponse> => {
  return await requestApi.get<IGetAreasResponse>(url);
};

export const useGetAreas = (
  options?: Omit<UseGetOptions<IGetAreasResponse>, "queryKey" | "queryFn">,
) => {
  return useGet({
    queryKey: ["admin-areas"],
    queryFn: getAreas,
    staleTime: 0,
    ...options,
  });
};
