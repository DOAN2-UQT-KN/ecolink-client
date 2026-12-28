import requestApi from "@/utils/requestApi";
import { ISignInResponse } from "./models/signIn";

const GOOGLE_CALLBACK_URL = "/api/v1/auth/oauth/google/callback";

export const googleCallback = async (
  idToken: string,
  nonce: string,
): Promise<ISignInResponse> => {
  return await requestApi.post<ISignInResponse>(GOOGLE_CALLBACK_URL, {
    idToken,
    nonce,
  });
};
