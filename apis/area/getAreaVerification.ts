import requestApi from "@/utils/requestApi";
import type { IGetAreaVerificationResponse } from "@/apis/area/models/area";
import { useGet, UseGetOptions } from "@/hooks/reactQuery";

export const getAreaVerification = async (
  areaId: string,
): Promise<IGetAreaVerificationResponse> => {
  return await requestApi.get<IGetAreaVerificationResponse>(
    `/api/v1/admin/areas/${areaId}/verification`,
  );
};

export const useGetAreaVerification = (
  areaId: string,
  options?: Omit<UseGetOptions<IGetAreaVerificationResponse>, "queryKey" | "queryFn">,
) => {
  return useGet({
    queryKey: ["admin-areas", areaId, "verification"],
    queryFn: () => getAreaVerification(areaId),
    staleTime: 0,
    ...options,
  });
};
