import requestApi from "@/utils/requestApi";
import { usePost, UsePostOptions } from "@/hooks/reactQuery";
import type { IBaseResponse } from "@/types/BaseResponse";

const url = "/api/v1/campaigns";

export type IThankCampaignResponse = IBaseResponse<{ thanks_count: number; thanked_by_me: boolean }>;

/** "Cảm ơn đội dọn" on a completed campaign (no points). */
export const thankCampaign = async (campaignId: string): Promise<IThankCampaignResponse> =>
  requestApi.put<IThankCampaignResponse>(`${url}/${campaignId}/thanks`, {});

export const useThankCampaign = (options?: UsePostOptions<IThankCampaignResponse, string>) =>
  usePost({ mutationFn: thankCampaign, ...options });
