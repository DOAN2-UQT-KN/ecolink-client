import requestApi from "@/utils/requestApi";
import type { ICreateVerificationInvitationResponse } from "@/apis/area/models/area";
import { usePost, UsePostOptions } from "@/hooks/reactQuery";

export const createVerificationInvitation = async (
  areaId: string,
): Promise<ICreateVerificationInvitationResponse> => {
  return await requestApi.post<ICreateVerificationInvitationResponse>(
    `/api/v1/admin/areas/${areaId}/verification-invitations`,
    undefined,
  );
};

export const useCreateVerificationInvitation = (
  options?: UsePostOptions<ICreateVerificationInvitationResponse, string>,
) => {
  return usePost({ mutationFn: createVerificationInvitation, ...options });
};
