import requestApi from "@/utils/requestApi";
import type {
  IGetNearRiskCellsRequest,
  IGetNearRiskCellsResponse,
} from "@/apis/risk-site/models/riskSite";
import { useGet, UseGetOptions } from "@/hooks/reactQuery";

const url = "/api/v1/risk-sites/near";

export const getNearRiskCells = async (
  req: IGetNearRiskCellsRequest,
): Promise<IGetNearRiskCellsResponse> => {
  return await requestApi.get<IGetNearRiskCellsResponse>(url, req);
};

/** Cells to check around a position that I have not answered yet, nearest first. */
export const useGetNearRiskCells = (
  req: IGetNearRiskCellsRequest | null,
  options?: Omit<UseGetOptions<IGetNearRiskCellsResponse>, "queryKey" | "queryFn">,
) => {
  return useGet({
    queryKey: ["risk-cells", "near", req],
    queryFn: () => getNearRiskCells(req as IGetNearRiskCellsRequest),
    enabled: req !== null,
    ...options,
  });
};
