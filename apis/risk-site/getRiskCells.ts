import requestApi from "@/utils/requestApi";
import type { IGetRiskCellsResponse } from "@/apis/risk-site/models/riskSite";
import { useGet, UseGetOptions } from "@/hooks/reactQuery";

const url = "/api/v1/risk-sites";

export const getRiskCells = async (): Promise<IGetRiskCellsResponse> => {
  return await requestApi.get<IGetRiskCellsResponse>(url, { tier: "high,medium" });
};

/** High and medium cells of the active model run, with my own answers when signed in. */
export const useGetRiskCells = (
  options?: Omit<UseGetOptions<IGetRiskCellsResponse>, "queryKey" | "queryFn">,
) => {
  return useGet({
    queryKey: ["risk-cells"],
    queryFn: getRiskCells,
    ...options,
  });
};
