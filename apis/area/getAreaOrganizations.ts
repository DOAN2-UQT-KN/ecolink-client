import requestApi from "@/utils/requestApi";
import type { IGetAreaOrganizationsResponse } from "@/apis/area/models/area";
import { useGet, UseGetOptions } from "@/hooks/reactQuery";

export const getAreaOrganizations = async (
  areaId: string,
): Promise<IGetAreaOrganizationsResponse> => {
  return await requestApi.get<IGetAreaOrganizationsResponse>(
    `/api/v1/admin/areas/${areaId}/organizations`,
  );
};

export const useGetAreaOrganizations = (
  areaId: string,
  options?: Omit<UseGetOptions<IGetAreaOrganizationsResponse>, "queryKey" | "queryFn">,
) => {
  return useGet({
    queryKey: ["admin-areas", areaId, "organizations"],
    queryFn: () => getAreaOrganizations(areaId),
    staleTime: 0,
    ...options,
  });
};
