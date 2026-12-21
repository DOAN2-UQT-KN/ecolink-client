import requestApi from "@/utils/requestApi";
import type {
  IRecordAreaSuggestionRequest,
  IRecordAreaSuggestionResponse,
} from "./models/areaSuggestion";

/** Records that a campaign uses an area picked from the forecast suggestions (UC02). */
export const recordAreaSuggestion = async ({
  campaignId,
  ...body
}: IRecordAreaSuggestionRequest): Promise<IRecordAreaSuggestionResponse> => {
  return await requestApi.post<IRecordAreaSuggestionResponse>(
    `/api/v1/campaigns/${campaignId}/area-suggestions`,
    body,
  );
};
