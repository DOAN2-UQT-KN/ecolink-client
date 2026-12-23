import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useGetAreaCleanups } from "@/apis/area/getAreaCleanups";
import { useGetAreaHistory } from "@/apis/area/getAreaHistory";
import type { AreaHistoryPeriod, IArea, IAreaCleanup } from "@/apis/area/models/area";
import { DataTable, type DataTableColumn } from "@/components/admin/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AREA_CLEANUP_OUTCOME_LABELS, AREA_HISTORY_PERIODS } from "@/constants/area";
import dynamic from "@/libs/dynamic";
import { Link, usePathname, useRouter, useSearchParams } from "@/libs/router";
import { formattedDate } from "@/utils/formattedDate";

import { AreaNowCharts } from "./AreaNowCharts";
import { NEW_TAB } from "./areaLinks";
import { HistoryChart } from "./HistoryChart";

// The map library is only fetched when this tab is shown.
const AreaMap = dynamic(() => import("./AreaMap"), {
  loading: () => <Skeleton className="h-[440px] w-full bg-muted" />,
});

export function HistoryTab({ area }: { area: IArea }) {
  const areaId = String(area.id);
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // In the URL, so that Back from a campaign keeps the period.
  const months = AREA_HISTORY_PERIODS.find((value) => String(value) === searchParams.get("months")) ?? 12;

  const setMonths = (value: string) => {
    const params = new URLSearchParams(searchParams);
    params.set("months", value);
    router.replace(`${pathname}?${params}`, { scroll: false });
  };

  const history = useGetAreaHistory(areaId, months);
  const data = history.data?.data;

  const monthName = (month: string) => {
    const [year, number] = month.split("-").map(Number);
    return new Date(year, number - 1).toLocaleDateString(i18n.resolvedLanguage === "vi" ? "vi-VN" : "en-US", {
      month: "long",
      year: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      <AreaNowCharts area={area} />

      <AreaMap key={area.id} areaId={areaId} />

      <div className="flex flex-wrap items-center gap-2">
        <Label htmlFor="history-period">{t("Period")}</Label>
        <Select value={String(months)} onValueChange={setMonths}>
          <SelectTrigger id="history-period" className="!h-10 w-48 !border !border-input bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {AREA_HISTORY_PERIODS.map((value: AreaHistoryPeriod) => (
              <SelectItem key={value} value={String(value)}>
                {t("Last {{count}} months", { count: value })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {history.isLoading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-80 w-full bg-muted" />
          <Skeleton className="h-32 w-full bg-muted" />
        </div>
      ) : history.error || !data ? (
        <div role="alert" className="space-y-3 rounded-md border border-border bg-card p-6 text-center">
          <p className="text-sm font-medium">{t("Could not load history.")}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void history.refetch()}>
            {t("Retry")}
          </Button>
        </div>
      ) : data.total_reports === 0 && data.total_cleanups === 0 ? (
        <p className="rounded-md border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          {t("No history for this period.")}
        </p>
      ) : (
        <>
          <HistoryChart areaId={area.id} months={data.months} />
          {/* The same figures for screen readers. */}
          <div className="sr-only">
            <Table>
              <TableCaption>{t("Verified reports and cleanups per month")}</TableCaption>
              <TableHeader>
                <TableRow>
                  {[t("Month"), t("Verified reports"), t("Cleanups_area")].map((title) => (
                    <TableHead key={title} scope="col">
                      {title}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.months.map((row) => (
                  <TableRow key={row.month}>
                    <TableHead scope="row">{monthName(row.month)}</TableHead>
                    <TableCell>{row.report_count}</TableCell>
                    <TableCell>{row.cleanup_count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Cleanups areaId={areaId} months={months} />
        </>
      )}
    </div>
  );
}

function Cleanups({ areaId, months }: { areaId: string; months: AreaHistoryPeriod }) {
  const { t } = useTranslation();
  const { data, isLoading, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage, isFetchNextPageError } =
    useGetAreaCleanups(areaId, months);
  const items = data?.pages.flatMap((page) => page.data?.items ?? []) ?? [];

  const columns: DataTableColumn<IAreaCleanup>[] = [
    {
      key: "campaign",
      title: t("Campaign"),
      className: "min-w-48 whitespace-normal [overflow-wrap:anywhere]",
      render: (_value, item) => (
        <Link
          href={`/campaigns/${item.campaign_id}`}
          {...NEW_TAB}
          className="font-medium underline-offset-4 hover:underline"
          onClick={(event) => event.stopPropagation()}
        >
          {item.campaign_title || t("Untitled campaign")}
          <ExternalLink className="ml-1.5 inline size-3.5 align-text-top text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">, {t("opens in a new tab")}</span>
        </Link>
      ),
    },
    {
      key: "date",
      title: t("Cleaned at"),
      className: "text-center tabular-nums md:w-44",
      render: (_value, item) => formattedDate(item.cleaned_at, true),
    },
    {
      key: "outcome",
      title: t("Outcome"),
      className: "text-center md:w-40",
      render: (_value, item) => t(AREA_CLEANUP_OUTCOME_LABELS[item.outcome]),
    },
    {
      key: "reports",
      title: t("Reports covered"),
      className: "text-center tabular-nums md:w-36",
      render: (_value, item) => item.report_count,
    },
  ];

  return (
    <section className="space-y-3">
      <h3 className="font-display-4 font-semibold">{t("Cleanup history")}</h3>
      <p className="text-sm text-muted-foreground">
        {t("Outcome and report count cover only the part of each cleanup inside this area.")}
      </p>
      <DataTable<IAreaCleanup>
        columns={columns}
        data={items}
        rowKey="shift_id"
        loading={isLoading}
        loadingRowCount={3}
        // A failed next page keeps the rows already shown; the button below retries it.
        error={error && !isFetchNextPageError ? t("Could not load cleanups.") : null}
        onRetry={() => void refetch()}
        emptyTitle={t("No cleanup was recorded in this period.")}
        onRowClick={(item) => window.open(`/campaigns/${item.campaign_id}`, "_blank", "noopener,noreferrer")}
      />
      {isFetchNextPageError && (
        <p role="alert" className="text-sm text-destructive">
          {t("Could not load cleanups.")}
        </p>
      )}
      {hasNextPage && (
        <Button type="button" variant="outline" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
          {isFetchNextPageError ? t("Retry") : t("Load more")}
        </Button>
      )}
    </section>
  );
}
