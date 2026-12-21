import requestApi from "@/utils/requestApi";
import type {
  IGetAreaSuggestionsRequest,
  IGetAreaSuggestionsResponse,
} from "./models/areaSuggestion";
import { useGet, UseGetOptions } from "@/hooks/reactQuery";

const url = "/api/v1/campaigns/area-suggestions";

export const getAreaSuggestions = async (
  req: IGetAreaSuggestionsRequest,
): Promise<IGetAreaSuggestionsResponse> => {
  return await requestApi.get<IGetAreaSuggestionsResponse>(url, req);
};

export const useGetAreaSuggestions = (
  req: IGetAreaSuggestionsRequest | null,
  options?: Omit<UseGetOptions<IGetAreaSuggestionsResponse>, "queryKey" | "queryFn">,
) => {
  return useGet({
    queryKey: ["campaign-area-suggestions", req],
    queryFn: () => getAreaSuggestions(req as IGetAreaSuggestionsRequest),
    enabled: Boolean(req),
    ...options,
  });
};
