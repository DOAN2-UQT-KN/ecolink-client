import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useGetRiskSites } from "@/apis/risk-site/getRiskSites";
import type {
  CellVerdictStatus,
  IRiskSiteRow,
  RiskTier,
} from "@/apis/risk-site/models/riskSite";
import {
  Breadcrumbs,
  type BreadcrumbItemProps,
} from "@/components/client/shared/Breadcrumbs";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/admin/shared/DataTable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUrlTab } from "@/hooks/useUrlTab";

import { ForecastEffectiveness } from "./_components/ForecastEffectiveness";

const TABS = ["checks", "effectiveness"] as const;

const STATUS_LABEL: Record<CellVerdictStatus, string> = {
  has_trash: "Has trash",
  no_trash: "No trash",
  disputed: "Disputed",
  unconfirmed: "Unconfirmed",
};

const STATUS_CLASS: Record<CellVerdictStatus, string> = {
  has_trash: "text-red-600",
  no_trash: "text-emerald-600",
  disputed: "text-amber-600",
  unconfirmed: "text-foreground-secondary",
};

const TIER_LABEL: Record<RiskTier, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

/** What people found when they went to check the cells of the risk model, per run and cell. */
export default function AdminRiskSitesPage() {
  const { t } = useTranslation();
  const [tab, setTab] = useUrlTab(TABS, "checks");
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20 });
  const { data, isLoading } = useGetRiskSites({
    page: pagination.page,
    limit: pagination.pageSize,
  });
  const rows = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;

  const breadcrumbs: BreadcrumbItemProps[] = useMemo(
    () => [
      { label: t("Dashboard"), path: "/admin", type: "link" },
      { label: t("Risk site checks"), path: "/admin/risk-sites", type: "page" },
    ],
    [t],
  );

  const columns: DataTableColumn<IRiskSiteRow>[] = useMemo(
    () => [
      {
        key: "address",
        title: t("Address"),
        className: "min-w-[260px]",
        render: (_, row) => (
          <div className="flex flex-col">
            <span className="font-medium">{row.address ?? row.cell_key}</span>
            <a
              href={`https://www.google.com/maps?q=${row.latitude},${row.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-600 hover:underline"
            >
              {row.latitude.toFixed(5)}, {row.longitude.toFixed(5)}
            </a>
          </div>
        ),
      },
      {
        key: "run",
        title: t("Model run"),
        className: "min-w-[150px]",
        render: (_, row) => (
          <div className="flex flex-col text-sm">
            <span>{row.version ?? t("Snapshot")}</span>
            <span className="text-xs text-foreground-secondary">
              {row.prompted_tier ? t(TIER_LABEL[row.prompted_tier]) : "—"}
              {row.risk != null ? ` · ${row.risk.toFixed(2)}` : ""}
            </span>
          </div>
        ),
      },
      {
        key: "status",
        title: t("Status"),
        className: "min-w-[130px]",
        render: (_, row) => (
          <span className={`font-medium ${STATUS_CLASS[row.status]}`}>
            {t(STATUS_LABEL[row.status])}
          </span>
        ),
      },
      {
        key: "yes",
        title: t("Has trash"),
        className: "min-w-[120px]",
        render: (_, row) => (
          <span className="font-semibold tabular-nums text-red-600">
            {row.yes_count}
          </span>
        ),
      },
      {
        key: "no",
        title: t("No trash"),
        className: "min-w-[120px]",
        render: (_, row) => (
          <span className="font-semibold tabular-nums text-emerald-600">
            {row.no_count}
          </span>
        ),
      },
      {
        key: "reports",
        title: t("Reports"),
        className: "min-w-[100px]",
        render: (_, row) => (
          <span className="tabular-nums">{row.report_count}</span>
        ),
      },
    ],
    [t],
  );

  return (
    <div className="space-y-6">
      <Breadcrumbs breadcrumbs={breadcrumbs} isAdmin={true} />
      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <div className="max-w-full overflow-x-auto">
          <TabsList className="h-10 border border-border bg-card">
            <TabsTrigger value="checks">{t("Risk site checks")}</TabsTrigger>
            <TabsTrigger value="effectiveness">{t("Forecast effectiveness")}</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="checks">
          <DataTable
            columns={columns}
            data={rows}
            loading={isLoading}
            rowKey={(row: IRiskSiteRow) => `${row.version ?? ""}|${row.cell_key}`}
            emptyTitle={t("No answers yet")}
            emptyDescription={t(
              "Answers appear here after people mark a place on the trash risk map.",
            )}
            pagination={{
              page: pagination.page,
              pageSize: pagination.pageSize,
              total,
              onPageChange: (page: number) =>
                setPagination((p) => ({ ...p, page })),
              onPageSizeChange: (pageSize: number) =>
                setPagination({ page: 1, pageSize }),
            }}
          />
        </TabsContent>
        <TabsContent value="effectiveness">
          <ForecastEffectiveness />
        </TabsContent>
      </Tabs>
    </div>
  );
}
