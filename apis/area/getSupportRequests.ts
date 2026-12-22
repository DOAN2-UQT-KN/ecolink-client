import requestApi from "@/utils/requestApi";
import type { IGetSupportRequestsResponse } from "@/apis/area/models/area";
import { useGetInfinite } from "@/hooks/reactQuery";

export const getSupportRequests = async (
  areaId: string,
  cursor?: string,
): Promise<IGetSupportRequestsResponse> => {
  return await requestApi.get<IGetSupportRequestsResponse>(
    `/api/v1/admin/areas/${areaId}/support-requests`,
    { cursor },
  );
};

export const useGetSupportRequests = (areaId: string) => {
  return useGetInfinite({
    queryKey: ["admin-areas", areaId, "support-requests"],
    queryFn: (cursor) => getSupportRequests(areaId, cursor),
    nextCursor: (page) => page.data?.next_cursor ?? undefined,
    staleTime: 0,
  });
};
