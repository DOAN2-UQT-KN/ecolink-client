import { useTranslation } from "react-i18next";

import { useGetAreas } from "@/apis/area/getAreas";
import { AccessRefused } from "@/components/admin/shared/AccessRefused";
import { Breadcrumbs } from "@/components/client/shared/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AREA_TABS } from "@/constants/area";
import { useUrlTab } from "@/hooks/useUrlTab";
import { Link, useParams } from "@/libs/router";

import { AreaRiskPill, AreaSuggestionLink } from "../../_components/AreaSummary";
import { CampaignsTab } from "./_components/CampaignsTab";
import { HistoryTab } from "./_components/HistoryTab";
import { ReportsTab } from "./_components/ReportsTab";
import { SupportTab } from "./_components/SupportTab";
import { VerificationTab } from "./_components/VerificationTab";

export default function AdminAreaPage() {
  const { t } = useTranslation();
  const { areaId } = useParams() as { areaId: string };
  const [tab, setTab] = useUrlTab(AREA_TABS, "reports");
  const { data, isLoading, error, refetch } = useGetAreas();
  const area = data?.data?.items.find((item) => String(item.id) === areaId);

  if (error?.status === 403) return <AccessRefused />;

  if (isLoading) {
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
              <span className="font-semibold">{area.unhandled_count}</span>
              <span className="block text-xs text-muted-foreground">
                {t("{{awaiting}} awaiting moderation, {{approved}} approved", {
                  awaiting: area.awaiting_moderation_count,
                  approved: area.approved_report_count,
                })}
              </span>
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-muted-foreground">{t("Upcoming campaigns")}</dt>
            <dd className="font-semibold tabular-nums">{area.upcoming_campaign_count}</dd>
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
          <TabsTrigger value="reports">{t("Reports")}</TabsTrigger>
          <TabsTrigger value="campaigns">{t("Campaigns")}</TabsTrigger>
          <TabsTrigger value="support">{t("Support")}</TabsTrigger>
          <TabsTrigger value="verification">{t("Verification")}</TabsTrigger>
          <TabsTrigger value="history">{t("History")}</TabsTrigger>
        </TabsList>
        <TabsContent value="reports">
          <ReportsTab areaId={areaId} />
        </TabsContent>
        <TabsContent value="campaigns">
          <CampaignsTab areaId={areaId} />
        </TabsContent>
        <TabsContent value="support">
          <SupportTab key={area.id} area={area} />
        </TabsContent>
        <TabsContent value="verification">
          <VerificationTab key={area.id} area={area} />
        </TabsContent>
        <TabsContent value="history">
          <HistoryTab areaId={areaId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
