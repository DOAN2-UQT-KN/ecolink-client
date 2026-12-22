import requestApi from "@/utils/requestApi";
import type { IGetForecastEffectivenessResponse } from "@/apis/risk-site/models/forecastEffectiveness";
import { useGet, UseGetOptions } from "@/hooks/reactQuery";

const url = "/api/v1/admin/risk-sites/effectiveness";

export const getForecastEffectiveness = async (
  version?: string,
): Promise<IGetForecastEffectivenessResponse> => {
  return await requestApi.get<IGetForecastEffectivenessResponse>(url, { version });
};

/** Without `version` the server picks the current forecast and returns it. */
export const useGetForecastEffectiveness = (
  version?: string,
  options?: Omit<UseGetOptions<IGetForecastEffectivenessResponse>, "queryKey" | "queryFn">,
) => {
  return useGet({
    queryKey: ["forecast-effectiveness", version ?? null],
    queryFn: () => getForecastEffectiveness(version),
    staleTime: 0,
    ...options,
  });
};
