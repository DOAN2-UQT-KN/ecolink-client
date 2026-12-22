import requestApi from "@/utils/requestApi";
import type {
  IAreaPageRequest,
  IGetAreaCampaignsResponse,
} from "@/apis/area/models/area";
import { useGet, UseGetOptions } from "@/hooks/reactQuery";

export const getAreaCampaigns = async (
  areaId: string,
  req: IAreaPageRequest,
): Promise<IGetAreaCampaignsResponse> => {
  return await requestApi.get<IGetAreaCampaignsResponse>(
    `/api/v1/admin/areas/${areaId}/campaigns`,
    req,
  );
};

export const useGetAreaCampaigns = (
  areaId: string,
  req: IAreaPageRequest,
  options?: Omit<UseGetOptions<IGetAreaCampaignsResponse>, "queryKey" | "queryFn">,
) => {
  return useGet({
    queryKey: ["admin-areas", areaId, "campaigns", req],
    queryFn: () => getAreaCampaigns(areaId, req),
    staleTime: 0,
    ...options,
  });
};
