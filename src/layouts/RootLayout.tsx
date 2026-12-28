import { useEffect } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router-dom";

import "@/app/globals.css";
import I18nProvider from "@/components/client/providers/I18nProvider";
import ReactQueryProvider from "@/components/client/providers/ReactQueryProvider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/libs/utils";
import { SosAvailabilityLocationSync } from "@/components/sos/SosAvailabilityLocationSync";

export default function RootLayout() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  // A new page starts at the top; on Back and Forward the browser restores the position itself.
  useEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  return (
    <div className={cn("font-sans min-h-screen", "[--font-sans:Inter,sans-serif]")}>
      <ReactQueryProvider>
        <TooltipProvider>
          <I18nProvider>
            <Outlet />
            <SosAvailabilityLocationSync />
          </I18nProvider>
        </TooltipProvider>
      </ReactQueryProvider>
      <Toaster />
    </div>
  );
}
