import { useEffect } from "react";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { useGetAreas } from "@/apis/area/getAreas";
import { AccessRefused } from "@/components/admin/shared/AccessRefused";
import { Breadcrumbs } from "@/components/client/shared/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AREA_SECTION_TABS, AREA_TABS, type AreaSection } from "@/constants/area";
import { useUrlTab } from "@/hooks/useUrlTab";
import { Link, useParams, usePathname, useRouter, useSearchParams } from "@/libs/router";

import { AreaRiskPill, AreaSuggestionLink } from "../../_components/AreaSummary";
import { HistoryTab } from "./_components/HistoryTab";
import { SupportTab } from "./_components/SupportTab";
import { VerificationTab } from "./_components/VerificationTab";

export default function AdminAreaPage() {
  const { t } = useTranslation();
  const { areaId } = useParams() as { areaId: string };
  const [tab, setTab] = useUrlTab(AREA_TABS, "history");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // `?tab=` naming a section (old links, suggestions): open the section's tab and go to it.
  const linked = searchParams.get("tab") ?? "";
  const legacy = (Object.keys(AREA_SECTION_TABS) as AreaSection[]).find((name) => name === linked);
  const section = searchParams.get("section");
  const queryClient = useQueryClient();
  const fetching = useIsFetching();
  const { data, isLoading, error, refetch } = useGetAreas();
  const area = data?.data?.items.find((item) => String(item.id) === areaId);

  useEffect(() => {
    if (!legacy) return;
    const params = new URLSearchParams(searchParams);
    params.set("tab", AREA_SECTION_TABS[legacy]);
    params.set("section", legacy);
    router.replace(`${pathname}?${params}`, { scroll: false });
  }, [legacy, pathname, router, searchParams]);

  useEffect(() => {
    // Wait for the content above the section, or it moves away again.
    if (!section || !area || fetching || queryClient.isFetching()) return;
    const element = document.getElementById(`area-section-${section}`);
    element?.focus({ preventScroll: true });
    element?.scrollIntoView({ block: "start" });
    const params = new URLSearchParams(searchParams);
    params.delete("section");
    router.replace(params.size ? `${pathname}?${params}` : pathname, { scroll: false });
  }, [section, area, fetching, queryClient, pathname, router, searchParams]);

  if (error?.status === 403) return <AccessRefused />;

  if (isLoading || legacy) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-5 w-48 bg-muted" />
        <Skeleton className="h-24 w-full bg-muted" />
        <Skeleton className="h-64 w-full bg-muted" />
      </div>
    );
  }

  if (error || !area) {
    return (
      <Empty role={error ? "alert" : undefined}>
        <EmptyHeader>
          <EmptyTitle>
            <h2 className="font-display-5 font-semibold">
              {error ? t("Could not load areas.") : t("Area not found")}
            </h2>
          </EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          {error && (
            <Button type="button" variant="outline" onClick={() => void refetch()}>
              {t("Retry")}
            </Button>
          )}
          <Button asChild variant="link">
            <Link href="/admin">{t("Back to dashboard")}</Link>
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        isAdmin
        breadcrumbs={[
          { label: "Dashboard", path: "/admin", type: "link" },
          { label: area.name, path: `/admin/areas/${area.id}`, type: "page" },
        ]}
      />

      <div className="space-y-4 rounded-[10px] border border-border bg-card p-4">
        <h2 className="font-display-6 font-semibold [overflow-wrap:anywhere]">{area.name}</h2>
        <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <dt className="text-muted-foreground">{t("Forecast risk")}</dt>
            <dd>
              <AreaRiskPill level={area.risk_level} />
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-muted-foreground">{t("Unhandled reports")}</dt>
            <dd className="tabular-nums">
              <span className={area.unhandled_count ? "font-semibold" : "text-muted-foreground"}>
                {area.unhandled_count}
              </span>
              {area.unhandled_count > 0 && (
                <span className="block text-xs text-muted-foreground">
                  {t("{{awaiting}} awaiting moderation, {{approved}} approved", {
                    awaiting: area.awaiting_moderation_count,
                    approved: area.approved_report_count,
                  })}
                </span>
              )}
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-muted-foreground">{t("Upcoming campaigns")}</dt>
            <dd className={`tabular-nums ${area.upcoming_campaign_count ? "font-semibold" : "text-muted-foreground"}`}>
              {area.upcoming_campaign_count}
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-muted-foreground">{t("Suggestion")}</dt>
            <dd>
              <AreaSuggestionLink area={area} />
            </dd>
          </div>
        </dl>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <TabsList className="!h-auto min-h-10 flex-wrap border border-border bg-card *:!h-8">
          <TabsTrigger value="history">{t("History")}</TabsTrigger>
          <TabsTrigger value="actions">{t("Request help")}</TabsTrigger>
        </TabsList>
        <TabsContent value="history">
          <HistoryTab area={area} />
        </TabsContent>
        <TabsContent value="actions">
          {/* A rule between the two, so each button plainly belongs to its own section. */}
          <div className="divide-y divide-border">
            <div id="area-section-support" tabIndex={-1} className="scroll-mt-20 pb-8 focus-visible:outline-2 focus-visible:outline-foreground">
              <SupportTab key={area.id} area={area} />
            </div>
            <div id="area-section-verification" tabIndex={-1} className="scroll-mt-20 pt-8 focus-visible:outline-2 focus-visible:outline-foreground">
              <VerificationTab key={area.id} area={area} />
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
