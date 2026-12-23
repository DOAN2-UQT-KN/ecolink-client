import requestApi from "@/utils/requestApi";
import type { IGetOperatingAreaOptionsResponse } from "@/apis/area/models/area";
import { useGet, UseGetOptions } from "@/hooks/reactQuery";

const url = "/api/v1/areas";

export const getOperatingAreaOptions = async (): Promise<IGetOperatingAreaOptionsResponse> => {
  return await requestApi.get<IGetOperatingAreaOptionsResponse>(url);
};

export const useGetOperatingAreaOptions = (
  options?: Omit<UseGetOptions<IGetOperatingAreaOptionsResponse>, "queryKey" | "queryFn">,
) => {
  return useGet({
    queryKey: ["operating-areas"],
    queryFn: getOperatingAreaOptions,
    ...options,
  });
};
