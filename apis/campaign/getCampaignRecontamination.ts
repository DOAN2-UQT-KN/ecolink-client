import requestApi from '@/utils/requestApi';
import { IBaseResponse } from '@/types/BaseResponse';
import { useGet, UseGetOptions } from '@/hooks/reactQuery';
import type { ICampaignRecontamination } from './models/recontamination';

const url = '/api/v1/campaigns';

export const getCampaignRecontamination = (campaignId: string): Promise<IBaseResponse<ICampaignRecontamination>> =>
  requestApi.get<IBaseResponse<ICampaignRecontamination>>(`${url}/${campaignId}/recontamination`);

export const useCampaignRecontamination = (
  campaignId: string,
  options?: Omit<UseGetOptions<IBaseResponse<ICampaignRecontamination>>, 'queryKey' | 'queryFn'>,
) =>
  useGet({
    queryKey: ['campaign-recontamination', campaignId],
    queryFn: () => getCampaignRecontamination(campaignId),
    ...options,
  });
