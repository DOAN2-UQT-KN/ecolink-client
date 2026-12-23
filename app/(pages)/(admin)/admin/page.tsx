import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useGetAreas } from "@/apis/area/getAreas";
import { AccessRefused } from "@/components/admin/shared/AccessRefused";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUrlTab } from "@/hooks/useUrlTab";
import dynamic from "@/libs/dynamic";
import { formattedDate } from "@/utils/formattedDate";

import { AreaCharts } from "./_components/AreaCharts";
import { AreaTable } from "./_components/AreaTable";
import { ForecastEffectiveness } from "./risk-sites/_components/ForecastEffectiveness";

const ReportMapTab = dynamic(() => import("./_components/ReportMapTab"), {
  loading: () => <Skeleton className="h-[560px] w-full bg-muted" />,
});

const TABS = ["areas", "map", "effectiveness"] as const;

export default function AdminDashboardPage() {
  const { t } = useTranslation();
  const [tab, setTab] = useUrlTab(TABS, "areas");
  // The effectiveness tab puts its forecast picker on the tabs row.
  const [controls, setControls] = useState<HTMLDivElement | null>(null);

  return (
    <div className="space-y-4">
      <h2 className="font-display-6 font-semibold">{t("Area dashboard")}</h2>
      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <TabsList className="!h-auto min-h-10 flex-wrap border border-border bg-card *:!h-8">
            <TabsTrigger value="areas">{t("Areas")}</TabsTrigger>
            <TabsTrigger value="map">{t("Map")}</TabsTrigger>
            <TabsTrigger value="effectiveness">{t("Forecast effectiveness")}</TabsTrigger>
          </TabsList>
          <div ref={setControls} className="max-w-full empty:hidden" />
        </div>
        <TabsContent value="areas">
          <AreasTab />
        </TabsContent>
        <TabsContent value="map">
          <ReportMapTab />
        </TabsContent>
        <TabsContent value="effectiveness">
          <ForecastEffectiveness controls={controls} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function AreasTab() {
  const { t } = useTranslation();
  const { data, isLoading, error, refetch } = useGetAreas();
  const publishedAt = data?.data?.forecast?.published_at;

  if (error?.status === 403) return <AccessRefused />;

  return (
    <div className="space-y-4">
      {publishedAt && (
        <p className="text-sm text-muted-foreground">
          {t("Forecast published on {{date}}", { date: formattedDate(publishedAt) })}
        </p>
      )}

      {/* On an error the table below shows the only message. */}
      {!error && <AreaCharts areas={data?.data?.items ?? []} loading={isLoading} />}

      <AreaTable
        areas={data?.data?.items ?? []}
        outside={data?.data?.outside}
        loading={isLoading}
        error={error ? t("Could not load areas.") : null}
        onRetry={() => void refetch()}
      />

      <p className="text-xs text-muted-foreground">
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className="underline-offset-4 hover:underline"
        >
          {t("Ward boundaries © OpenStreetMap contributors")}
        </a>
      </p>
    </div>
  );
}
