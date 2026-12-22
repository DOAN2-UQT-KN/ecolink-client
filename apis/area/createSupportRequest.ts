import requestApi from "@/utils/requestApi";
import type {
  ICreateSupportRequestRequest,
  ICreateSupportRequestResponse,
} from "@/apis/area/models/area";
import { usePost, UsePostOptions } from "@/hooks/reactQuery";

export const createSupportRequest = async ({
  areaId,
  ...body
}: ICreateSupportRequestRequest): Promise<ICreateSupportRequestResponse> => {
  return await requestApi.post<ICreateSupportRequestResponse>(
    `/api/v1/admin/areas/${areaId}/support-requests`,
    body,
  );
};

export const useCreateSupportRequest = (
  options?: UsePostOptions<ICreateSupportRequestResponse, ICreateSupportRequestRequest>,
) => {
  return usePost({ mutationFn: createSupportRequest, ...options });
};
