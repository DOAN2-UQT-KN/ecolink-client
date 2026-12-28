import { useTranslation } from "react-i18next";
import { useEffect, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "@/libs/router";
import PageSuspense from "@/components/client/shared/PageSuspense";
import { getMe } from "@/apis/auth/getMe";
import { googleCallback } from "@/apis/auth/googleCallback";
import { consumeGoogleState } from "@/apis/auth/googleSignIn";
import showMessage, { MessageLevel } from "@/utils/showMessage";
import useAuthStore from "@/stores/useAuthStore";
import { handleSignInSuccess } from "@/app/(pages)/(auth)/sign-in/_services/auth.service";

export default function GoogleCallbackView() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const handledRef = useRef(false);

  const handleCallback = useCallback(async () => {
    if (handledRef.current) {
      return;
    }
    handledRef.current = true;

    const fail = () => {
      showMessage({
        level: MessageLevel.Error,
        title: t("Could not sign in with Google. Please try again."),
      });
      router.push("/sign-in");
    };

    // Google puts the token after "#", so it never reaches a server log; drop it from the
    // address bar and the history as well.
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    window.history.replaceState(null, "", window.location.pathname);

    const idToken = fragment.get("id_token");
    const success = searchParams.get("success");
    const error = fragment.get("error") ?? searchParams.get("error");

    if (error) {
      fail();
      return;
    }

    if (idToken) {
      const nonce = consumeGoogleState(fragment.get("state"));
      if (!nonce) {
        fail();
        return;
      }
      try {
        const res = await googleCallback(idToken, nonce);
        handleSignInSuccess(res, router, "/");
      } catch {
        fail();
      }
      return;
    }

    if (success === "true") {
      try {
        const res = await getMe();
        if (res.data?.user) {
          useAuthStore.getState().setUser(res.data.user);
          useAuthStore.getState().setIsAuthenticated(true);
        }
      } catch {
        // Cookie might be set but user fetch failed, still redirect to home
      }
      router.push("/");
      return;
    }

    fail();
  }, [searchParams, router, t]);

  useEffect(() => {
    handleCallback();
  }, [handleCallback]);

  return <PageSuspense pageName="google-callback" />;
}
