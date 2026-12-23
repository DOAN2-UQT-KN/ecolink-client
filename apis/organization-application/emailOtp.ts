import requestApi from "@/utils/requestApi";
import {
  useGet,
  UseGetOptions,
  usePost,
  UsePostOptions,
} from "@/hooks/reactQuery";
import { MessageType } from "@/utils/showMessage";
import {
  IRequestApplicationOtpRequest,
  IRequestApplicationOtpResponse,
  IResolveApplicationEmailLinkRequest,
  IResolveApplicationEmailLinkResponse,
  IVerifyApplicationOtpRequest,
  IVerifyApplicationOtpResponse,
} from "./models/emailOtp";

const url = "/api/v1/organization-applications/email-otp";

export const requestApplicationOtp = async (
  req: IRequestApplicationOtpRequest,
): Promise<IRequestApplicationOtpResponse> => {
  // Longer than the server's own wait for the mail server, so its answer is not cut off.
  return await requestApi.post<IRequestApplicationOtpResponse>(url, req, { timeout: 50_000 });
};

export const useRequestApplicationOtp = (
  options?: UsePostOptions<
    IRequestApplicationOtpResponse,
    IRequestApplicationOtpRequest
  >,
) => {
  return usePost({
    mutationFn: requestApplicationOtp,
    // Every outcome is shown inline on the email step.
    silentError: true,
    ...options,
  });
};

export const verifyApplicationOtp = async (
  req: IVerifyApplicationOtpRequest,
): Promise<IVerifyApplicationOtpResponse> => {
  return await requestApi.post<IVerifyApplicationOtpResponse>(
    `${url}/verify`,
    req,
  );
};

export const useVerifyApplicationOtp = (
  options?: UsePostOptions<
    IVerifyApplicationOtpResponse,
    IVerifyApplicationOtpRequest
  >,
) => {
  return usePost({
    mutationFn: verifyApplicationOtp,
    messageError: { type: MessageType.Toast },
    ...options,
  });
};

export const resolveApplicationEmailLink = async (
  req: IResolveApplicationEmailLinkRequest,
): Promise<IResolveApplicationEmailLinkResponse> => {
  return await requestApi.get<IResolveApplicationEmailLinkResponse>(
    `${url}/link`,
    req,
  );
};

export const useResolveApplicationEmailLink = (
  req: IResolveApplicationEmailLinkRequest,
  options?: Omit<
    UseGetOptions<IResolveApplicationEmailLinkResponse>,
    "queryKey" | "queryFn"
  >,
) => {
  return useGet({
    queryKey: ["application-email-link", req],
    queryFn: () => resolveApplicationEmailLink(req),
    retry: false,
    refetchOnWindowFocus: false,
    ...options,
  });
};
