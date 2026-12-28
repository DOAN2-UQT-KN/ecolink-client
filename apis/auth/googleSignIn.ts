import { useTranslation } from "react-i18next";
import requestApi from "@/utils/requestApi";
import showMessage, { MessageLevel } from "@/utils/showMessage";

const url = "/api/v1/auth/oauth/google";

type GoogleAuthUrlApiResponse = {
  data?: {
    authorizationUrl?: string;
    authorization_url?: string;
  };
};

export const getGoogleAuthorizationUrl = async (
  state: string,
): Promise<{
  data: {
    authorizationUrl: string;
  };
}> => {
  const response = await requestApi.get<GoogleAuthUrlApiResponse>(url, { state });
  const authorizationUrl =
    response?.data?.authorizationUrl ?? response?.data?.authorization_url;

  if (!authorizationUrl) {
    throw new Error("Google authorization URL is missing from response");
  }

  return {
    data: {
      authorizationUrl,
    },
  };
};

const STATE_KEY = "google_oauth_state";

/** True when Google sent back the state this tab started with. Each state works once. */
export const consumeGoogleState = (state: string | null): boolean => {
  const expected = sessionStorage.getItem(STATE_KEY);
  sessionStorage.removeItem(STATE_KEY);
  return !!expected && expected === state;
};

/** Sends the browser to Google; used by both the sign-in and the sign-up page. */
export const useStartGoogleSignIn = () => {
  const { t } = useTranslation();
  return async () => {
    try {
      const state = crypto.randomUUID();
      sessionStorage.setItem(STATE_KEY, state);
      const response = await getGoogleAuthorizationUrl(state);
      window.location.href = response.data.authorizationUrl;
    } catch {
      showMessage({
        level: MessageLevel.Error,
        title: t("Could not sign in with Google. Please try again."),
      });
    }
  };
};
