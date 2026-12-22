import { useTranslation } from "react-i18next";

import { useGetSupportRequests } from "@/apis/area/getSupportRequests";
import type { ISupportRequest } from "@/apis/area/models/area";
import { DataTable, type DataTableColumn } from "@/components/admin/shared/DataTable";
import { Button } from "@/components/ui/button";
import { formattedDate } from "@/utils/formattedDate";

export function SupportHistory({ areaId }: { areaId: string }) {
  const { t } = useTranslation();
  const { data, isLoading, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage, isFetchNextPageError } =
    useGetSupportRequests(areaId);
  const items = data?.pages.flatMap((page) => page.data?.items ?? []) ?? [];

  const columns: DataTableColumn<ISupportRequest>[] = [
    { key: "date", title: t("Date"), render: (_value, item) => formattedDate(item.created_at, true) },
    {
      key: "organization",
      title: t("Organization"),
      className: "min-w-36 whitespace-normal",
      render: (_value, item) => item.organization_name,
    },
    { key: "sender", title: t("Sent by"), render: (_value, item) => item.sent_by_name ?? t("Name unavailable") },
    {
      key: "note",
      title: t("Request note"),
      className: "min-w-48 whitespace-pre-wrap [overflow-wrap:anywhere]",
      render: (_value, item) => item.note || t("No note"),
    },
    {
      key: "approved",
      title: t("Approved reports when sent"),
      className: "tabular-nums",
      render: (_value, item) => item.approved_report_count,
    },
  ];

  return (
    <section className="space-y-3">
      <h3 className="font-display-4 font-semibold">{t("Past support requests")}</h3>
      <DataTable<ISupportRequest>
        columns={columns}
        data={items}
        rowKey="id"
        loading={isLoading}
        loadingRowCount={3}
        // A failed next page keeps the rows already shown; the button below retries it.
        error={error && !isFetchNextPageError ? t("Could not load past support requests.") : null}
        onRetry={() => void refetch()}
        emptyTitle={t("No support request has been sent for this area yet.")}
      />
      {isFetchNextPageError && (
        <p role="alert" className="text-sm text-destructive">
          {t("Could not load past support requests.")}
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
