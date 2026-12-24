import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Suspense, useEffect } from "react";
import { useTranslation } from "react-i18next";

import Header from "@/components/client/layout/Header";
import Footer from "@/components/client/layout/Footer";
import AppSidebar from "@/components/client/layout/AppSidebar";
import { AppTabBar } from "@/components/client/layout/AppTabBar";
import { getNavMode } from "@/components/client/layout/navConfig";
import ClickSpark from "@/components/ui/ClickSpark";
import AiChatWidget from "@/components/client/ai-chat/AiChatWidget";
import { Skeleton } from "@/components/ui/skeleton";
import { useActingIdentity } from "@/hooks/useActingIdentity";
import useAuthStore from "@/stores/useAuthStore";
import showMessage, { MessageLevel, MessageType } from "@/utils/showMessage";

export default function MainLayout() {
  const { pathname, search } = useLocation();
  const hasHydrated = useAuthStore((s) => s.has_hydrated);
  const isAuthenticated = useAuthStore((s) => s.is_authenticated);
  const signedIn = hasHydrated && isAuthenticated;
  const mode = getNavMode(pathname);
  const { t } = useTranslation();
  const { active, activeId, isSuccess, isLoading } = useActingIdentity();
  // Personal pages are blocked while acting as an owned org (plan D3). Unknown id or query error: render as Myself.
  const blockedBy = mode === "profile" && activeId && isSuccess ? active : null;
  const waitingForOrgs = mode === "profile" && Boolean(activeId) && isLoading;

  useEffect(() => {
    if (blockedBy) {
      showMessage({ type: MessageType.Toast, level: MessageLevel.Info, title: t("Switch to Myself to open personal pages") });
    }
  }, [pathname, blockedBy, t]);

  if (hasHydrated && !isAuthenticated && mode !== "home") {
    return <Navigate to={"/sign-in?redirect=" + encodeURIComponent(pathname + search)} replace />;
  }
  // Target is an org-mode URL, which this guard never handles, so no loop.
  if (blockedBy) {
    return <Navigate to={`/organizations/${encodeURIComponent(blockedBy.slug)}/manage/campaigns`} replace />;
  }

  return (
    <>
      <Header />
      <ClickSpark
        sparkColor="#665814"
        sparkSize={10}
        sparkRadius={15}
        sparkCount={8}
        duration={400}
      >
        {signedIn ? (
          <div className="block min-[820px]:grid min-[820px]:grid-cols-[64px_minmax(0,1fr)] min-[820px]:gap-4 min-[820px]:px-4 min-[1180px]:grid-cols-[232px_minmax(0,1fr)] min-[1180px]:gap-6 min-[1180px]:px-6">
            <AppSidebar mode={mode} />
            <main className="px-(--page-px) py-4 [--page-px:1rem] min-[820px]:px-0 pb-[calc(8.5rem+env(safe-area-inset-bottom))] min-[820px]:pb-10 min-[1180px]:[--page-px:1.5rem]">
              {waitingForOrgs ? (
                <div className="space-y-3 py-4">
                  <Skeleton className="h-8 w-56" />
                  <Skeleton className="h-48 w-full rounded-xl" />
                </div>
              ) : (
                <Outlet />
              )}
            </main>
            <AppTabBar mode={mode} />
          </div>
        ) : (
          <main className="px-(--page-px) py-6 [--page-px:20px] lg:[--page-px:80px]">
            <Outlet />
          </main>
        )}
      </ClickSpark>
      <Suspense fallback={null}>
        <AiChatWidget aboveTabBar={signedIn} />
      </Suspense>
      <Footer />
    </>
  );
}
