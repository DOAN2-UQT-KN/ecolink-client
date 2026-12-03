import { useEffect } from "react";
import { getMe } from "@/apis/auth/getMe";
import useAuthStore from "@/stores/useAuthStore";
import HeroSection from "./_components/HeroSection";
import { Divider } from "@/components/client/shared/Divider";
import ProblemAndSolution from "./_components/ProblemAndSolution";
import ForVolunteers from "./_components/ForVolunteers";
// import ForCitizens from "./_components/ForCitizens";
import CallToAction from "./_components/CallToAction";
import { FeedView } from "./_components/feed/FeedView";

/** Signed in: the feed (specs/019). Guests keep the landing page. */
export default function Home() {
  const isAuthenticated = useAuthStore((s) => s.is_authenticated);
  const hasHydrated = useAuthStore((s) => s.has_hydrated);
  useEffect(() => {
    if (!useAuthStore.getState().accessToken) return;
    void getMe()
      .then((res) => {
        const nextUser = res?.data?.user;
        if (nextUser) useAuthStore.getState().setUser(nextUser);
      })
      .catch(() => undefined);
  }, []);

  if (!hasHydrated) return null;
  if (isAuthenticated) return <FeedView />;

  return (
    <div className="flex flex-col  items-center justify-center  bg-background-primary font-sans dark:bg-black">
      <HeroSection />

      <Divider className="text-background-tertiary my-15" />

      <ProblemAndSolution />

      <Divider className="text-background-tertiary my-15" />

      <ForVolunteers />

      <Divider className="text-background-tertiary my-15" />

      <CallToAction />
    </div>
  );
}
