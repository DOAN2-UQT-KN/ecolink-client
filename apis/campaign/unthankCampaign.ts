import requestApi from "@/utils/requestApi";
import { usePost, UsePostOptions } from "@/hooks/reactQuery";
import type { IThankCampaignResponse } from "./thankCampaign";

const url = "/api/v1/campaigns";

/** Takes back "Cảm ơn đội dọn". */
export const unthankCampaign = async (campaignId: string): Promise<IThankCampaignResponse> =>
  requestApi.delete<IThankCampaignResponse>(`${url}/${campaignId}/thanks`);

export const useUnthankCampaign = (options?: UsePostOptions<IThankCampaignResponse, string>) =>
  usePost({ mutationFn: unthankCampaign, ...options });
