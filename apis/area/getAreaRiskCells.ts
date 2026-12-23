import requestApi from "@/utils/requestApi";
import type { IGetAreaRiskCellsResponse } from "@/apis/risk-site/models/riskSite";
import { useGet, UseGetOptions } from "@/hooks/reactQuery";

/** High and medium cells of the active forecast in one area, with their check result. */
export const getAreaRiskCells = async (areaId: string): Promise<IGetAreaRiskCellsResponse> => {
  return await requestApi.get<IGetAreaRiskCellsResponse>(`/api/v1/admin/areas/${areaId}/risk-cells`);
};

export const useGetAreaRiskCells = (
  areaId: string,
  options?: Omit<UseGetOptions<IGetAreaRiskCellsResponse>, "queryKey" | "queryFn">,
) => {
  return useGet({
    queryKey: ["admin-areas", areaId, "risk-cells"],
    queryFn: () => getAreaRiskCells(areaId),
    ...options,
  });
};
