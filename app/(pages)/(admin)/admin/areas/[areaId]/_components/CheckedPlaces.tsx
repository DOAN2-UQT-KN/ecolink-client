import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { useGetAreas } from "@/apis/area/getAreas";
import { useGetRiskSites } from "@/apis/risk-site/getRiskSites";
import type { IRiskSiteRow } from "@/apis/risk-site/models/riskSite";
import { useAdminLayout } from "@/app/(pages)/(admin)/_context/AdminLayoutContext";
import { DataTable, type DataTableColumn } from "@/components/admin/shared/DataTable";
import { Pill } from "@/components/ui/Pill";
import {
  AREA_RISK_LABELS,
  AREA_RISK_TONE,
  AREA_SPOT_STATUS_LABELS,
  AREA_SPOT_STATUS_TONE,
} from "@/constants/area";
import { usePathname, useRouter, useSearchParams } from "@/libs/router";
import { formattedDate } from "@/utils/formattedDate";

import { useClampPage } from "./usePageParams";

const PAGE_SIZE = 10;

/** Places residents have answered about, over every forecast run. */
export function CheckedPlaces({ areaId, currentVersion }: { areaId: string; currentVersion: string | null | undefined }) {
  const { t } = useTranslation();
  const isDark = useAdminLayout().theme === "dark";
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const page = Math.max(1, Math.trunc(Number(searchParams.get("checks_page"))) || 1);
  const setPage = useCallback(
    (next: number) => {
      const params = new URLSearchParams(searchParams);
      params.set("checks_page", String(next));
      router.replace(`${pathname}?${params}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const { data, isLoading, error, refetch } = useGetRiskSites({
    area_id: Number(areaId),
    page,
    limit: PAGE_SIZE,
  });
  const publishedAt = useGetAreas().data?.data?.forecast?.published_at;
  useClampPage(data?.data?.total_pages, page, setPage);

  const columns: DataTableColumn<IRiskSiteRow>[] = [
    {
      key: "address",
      title: t("Address"),
      className: "min-w-[220px] text-left whitespace-normal",
      render: (_, row) => (
        <a
          href={`https://www.google.com/maps?q=${row.latitude},${row.longitude}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium underline-offset-4 hover:underline"
        >
          {row.address || `${row.latitude.toFixed(5)}, ${row.longitude.toFixed(5)}`}
          <span className="sr-only">, {t("opens in a new tab")}</span>
        </a>
      ),
    },
    {
      key: "forecast",
      title: t("Forecast"),
      className: "w-44 text-center",
      render: (_, row) => {
        const current = !!row.version && row.version === currentVersion;
        return (
          <div className="flex flex-col text-sm">
            <span>
              {current
                ? t("Current forecast")
                : row.version
                  ? t("Earlier forecast")
                  : t("Old static map")}
            </span>
            <span className="text-xs text-muted-foreground">
              {current ? formattedDate(publishedAt ?? undefined) : row.version}
            </span>
          </div>
        );
      },
    },
    {
      key: "tier",
      title: t("Forecast level"),
      className: "w-28 text-center",
      render: (_, row) =>
        row.prompted_tier ? (
          <Pill tone={AREA_RISK_TONE[row.prompted_tier]} isDark={isDark}>
            {t(AREA_RISK_LABELS[row.prompted_tier])}
          </Pill>
        ) : null,
    },
    {
      key: "status",
      title: t("Status"),
      className: "w-36 text-center",
      render: (_, row) => (
        <Pill tone={AREA_SPOT_STATUS_TONE[row.status]} isDark={isDark}>
          {t(AREA_SPOT_STATUS_LABELS[row.status])}
        </Pill>
      ),
    },
    {
      key: "answers",
      title: t("Answers (trash / none)"),
      className: "w-32 text-center tabular-nums",
      render: (_, row) => `${row.yes_count} / ${row.no_count}`,
    },
    {
      key: "reports",
      title: t("Reports"),
      className: "w-24 text-center tabular-nums",
      render: (_, row) => row.report_count,
    },
    {
      key: "last",
      title: t("Last answer"),
      className: "w-32 text-center tabular-nums",
      render: (_, row) => formattedDate(row.last_voted_at),
    },
  ];

  return (
    <section className="space-y-3">
      <h3 className="font-display-4 font-semibold">{t("Places already checked")}</h3>
      <p className="text-sm text-muted-foreground">
        {t("Covers every forecast so far, so the numbers can differ from the progress above, which is for the current forecast only.")}
      </p>
      <DataTable<IRiskSiteRow>
        columns={columns}
        data={data?.data?.items ?? []}
        rowKey={(row) => `${row.version ?? ""}|${row.cell_key}`}
        loading={isLoading}
        loadingRowCount={3}
        error={error ? t("Could not load checked places.") : null}
        onRetry={() => void refetch()}
        emptyTitle={t("No place in this area has been checked yet.")}
        pagination={{ page, pageSize: PAGE_SIZE, total: data?.data?.total ?? 0, onPageChange: setPage }}
      />
    </section>
  );
}
