import requestApi from "@/utils/requestApi";
import type { IBaseResponse } from "@/types/BaseResponse";
import { usePost, UsePostOptions } from "@/hooks/reactQuery";

/** Served by UC01 (feat/uc01-verify-forecast): ask people near a forecast cell to check it. */
const url = "/api/v1/risk-sites/verification-requests";

export interface IRequestRiskVerificationRequest {
  cell_key: string;
  organization_id: string;
}

export type IRequestRiskVerificationResponse = IBaseResponse<unknown>;

export const requestRiskVerification = async (
  data: IRequestRiskVerificationRequest,
): Promise<IRequestRiskVerificationResponse> => {
  return await requestApi.post<IRequestRiskVerificationResponse>(url, data);
};

export const useRequestRiskVerification = (
  options?: UsePostOptions<IRequestRiskVerificationResponse, IRequestRiskVerificationRequest>,
) => {
  return usePost({ mutationFn: requestRiskVerification, ...options });
};
