import requestApi from "@/utils/requestApi";
import type { IAreaPageRequest, IGetAreaOrganizationsResponse } from "@/apis/area/models/area";
import { useGet, UseGetOptions } from "@/hooks/reactQuery";

export const getAreaOrganizations = async (
  areaId: string,
  req: IAreaPageRequest,
): Promise<IGetAreaOrganizationsResponse> => {
  return await requestApi.get<IGetAreaOrganizationsResponse>(
    `/api/v1/admin/areas/${areaId}/organizations`,
    req,
  );
};

export const useGetAreaOrganizations = (
  areaId: string,
  req: IAreaPageRequest,
  options?: Omit<UseGetOptions<IGetAreaOrganizationsResponse>, "queryKey" | "queryFn">,
) => {
  return useGet({
    queryKey: ["admin-areas", areaId, "organizations", req],
    queryFn: () => getAreaOrganizations(areaId, req),
    staleTime: 0,
    ...options,
  });
};
