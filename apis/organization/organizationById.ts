import requestApi from "@/utils/requestApi";
import {
  IGetOrganizationByIdResponse,
  IUpdateOrganizationRequest,
  IUpdateOrganizationResponse,
  IVerifyOrganizationResponse,
  IResendContactEmailResponse,
  IVerifyOrganizationRequest,
} from "./models/organizationById";
import { ICreateJoinRequestResponse } from "./models/joinRequestById";
import {
  useGet,
  UseGetOptions,
  usePost,
  UsePostOptions,
} from "@/hooks/reactQuery";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { MessageType } from "@/utils/showMessage";
import { IGetMembersRequest, IGetMembersResponse } from "./models/organizationMembers";
import { IGetJoinRequestsRequest, IGetJoinRequestsResponse } from "./models/joinRequestModels";

const url = "/api/v1/organizations";

// GET /api/v1/organizations/{id}
export const getOrganizationById = async (
  id: string,
): Promise<IGetOrganizationByIdResponse> => {
  return await requestApi.get<IGetOrganizationByIdResponse>(`${url}/${id}`);
};

export const useGetOrganizationById = (
  id: string,
  options?: Omit<
    UseGetOptions<IGetOrganizationByIdResponse>,
    "queryKey" | "queryFn"
  >,
) => {
  return useGet({
    queryKey: ["organization", id],
    queryFn: () => getOrganizationById(id),
    ...options,
  });
};

// PUT /api/v1/organizations/{id}/verify
export const verifyOrganization = async (
  params: IVerifyOrganizationRequest,
): Promise<IVerifyOrganizationResponse> => {
  const {id, ...rest} = params;
  return await requestApi.put<IVerifyOrganizationResponse>(
    `${url}/${id}/verify`,
    {...rest}
    ,
  );
};

/** Placeholder until the backend exposes a reject endpoint. */
export async function rejectOrganizationMock(_id: string): Promise<void> {
  await new Promise((r) => setTimeout(r, 280));
}

export const useVerifyOrganization = (
  options?: UsePostOptions<IVerifyOrganizationResponse, IVerifyOrganizationRequest>,
) => {
  const { t } = useTranslation();
  return usePost({
    mutationFn: verifyOrganization,
    messageSuccess: {
      content: t("Organization verified successfully"),
      type: MessageType.Toast,
    },
    messageError: {
      type: MessageType.Toast,
    },
    ...options,
  });
};

// PUT /api/v1/organizations/{id}
export const updateOrganization = async ({
  id,
  data,
}: {
  id: string;
  data: IUpdateOrganizationRequest;
}): Promise<IUpdateOrganizationResponse> => {
  return await requestApi.put<IUpdateOrganizationResponse>(
    `${url}/${id}`,
    data,
  );
};

export const useUpdateOrganization = (
  options?: UsePostOptions<
    IUpdateOrganizationResponse,
    { id: string; data: IUpdateOrganizationRequest }
  >,
) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return usePost({
    // Refetch before resolving, so a reopened edit form never starts from the old data.
    mutationFn: async (variables) => {
      const response = await updateOrganization(variables);
      await Promise.all(
        [
          ["organization", variables.id],
          ["organization-by-slug"],
          ["organizations"],
          ["my-organizations"],
          ["owned-organizations"],
        ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      );
      return response;
    },
    messageSuccess: {
      content: t("Organization updated successfully"),
      type: MessageType.Toast,
    },
    messageError: {
      type: MessageType.Toast,
    },
    ...options,
  });
};

// POST /api/v1/organizations/{id}/resend-contact-email
export const resendContactEmail = async (
  id: string,
): Promise<IResendContactEmailResponse> => {
  return await requestApi.post<IResendContactEmailResponse>(
    `${url}/${id}/resend-contact-email`,
    undefined,
  );
};

export const useResendContactEmail = (
  options?: UsePostOptions<IResendContactEmailResponse, string>,
) => {
  const { t } = useTranslation();
  return usePost({
    mutationFn: resendContactEmail,
    messageSuccess: {
      content: t("Contact email resent successfully"),
      type: MessageType.Toast,
    },
    messageError: {
      type: MessageType.Toast,
    },
    ...options,
  });
};

// POST /api/v1/organizations/{id}/join-requests
export const createJoinRequest = async (
  id: string,
): Promise<ICreateJoinRequestResponse> => {
  return await requestApi.post<ICreateJoinRequestResponse>(
    `${url}/${id}/join-requests`,
    undefined,
  );
};

export const useCreateJoinRequest = (
  options?: UsePostOptions<ICreateJoinRequestResponse, string>,
) => {
  const { t } = useTranslation();
  return usePost({
    mutationFn: createJoinRequest,
    messageSuccess: {
      content: t("Join request sent successfully"),
      type: MessageType.Toast,
    },
    messageError: {
      type: MessageType.Toast,
    },
    ...options,
  });
};

// GET /api/v1/organizations/{id}/members
export const getMembersByOrg = async (
  req: IGetMembersRequest,
): Promise<IGetMembersResponse> => {
  const { organization_id, ...rest } = req;
  return await requestApi.get<IGetMembersResponse>(`${url}/${organization_id}/members`, rest);
};

export const useGetMembersByOrg = (
  req: IGetMembersRequest,
  options?: Omit<
    UseGetOptions<IGetMembersResponse>,
    "queryKey" | "queryFn"
  >,
) => {
  return useGet({
    queryKey: [
      "organization-members",
      req.organization_id,
      req.page ?? 1,
      req.limit ?? 20,
      req.search ?? "",
      req.roles ?? "",
      req.name ?? "",
      req.sort_by ?? null,
      req.sort_order ?? null,
    ],
    queryFn: () => getMembersByOrg(req),
    ...options,
  });
};


// GET /api/v1/organizations/{id}/join-requests
export const getJoinRequestsByOrg = async (
  req: IGetJoinRequestsRequest,
): Promise<IGetJoinRequestsResponse> => {
  const { organization_id, ...rest } = req;
  return await requestApi.get<IGetJoinRequestsResponse>(`${url}/${organization_id}/join-requests`, rest);
};

export const useGetJoinRequestsByOrg = (
  req: IGetJoinRequestsRequest,
  options?: Omit<
    UseGetOptions<IGetJoinRequestsResponse>,
    "queryKey" | "queryFn"
  >,
) => {
  return useGet({
    queryKey: [
      "organization-join-requests",
      req.organization_id,
      req.page ?? 1,
      req.limit ?? 20,
      req.status ?? null,
      req.sort_by ?? null,
      req.sort_order ?? null,
    ],
    queryFn: () => getJoinRequestsByOrg(req),
    ...options,
  });
};
