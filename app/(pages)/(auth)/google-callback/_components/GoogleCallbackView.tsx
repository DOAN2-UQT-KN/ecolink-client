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

    const code = searchParams.get("code");
    const success = searchParams.get("success");
    const error = searchParams.get("error");

    if (error) {
      fail();
      return;
    }

    if (code) {
      if (!consumeGoogleState(searchParams.get("state"))) {
        fail();
        return;
      }
      try {
        const res = await googleCallback(code);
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
