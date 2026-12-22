import { useTranslation } from "react-i18next";

import { useGetAreaReports } from "@/apis/area/getAreaReports";
import type { IAreaReport } from "@/apis/area/models/area";
import { useAdminLayout } from "@/app/(pages)/(admin)/_context/AdminLayoutContext";
import { DataTable, type DataTableColumn } from "@/components/admin/shared/DataTable";
import { StatusTag } from "@/components/ui/StatusTag";
import { getSeverityLevel } from "@/constants/severity";
import { STATUS } from "@/constants/status";
import { Link, useRouter } from "@/libs/router";
import { formattedDate } from "@/utils/formattedDate";

import { useClampPage, usePageParams } from "./usePageParams";

export function ReportsTab({ areaId }: { areaId: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const isDark = useAdminLayout().theme === "dark";
  const { page, limit, onPageChange, onPageSizeChange } = usePageParams();
  const { data, isLoading, error, refetch } = useGetAreaReports(areaId, { page, limit });
  useClampPage(data?.data?.total_pages, page, onPageChange);

  const columns: DataTableColumn<IAreaReport>[] = [
    {
      key: "title",
      title: t("Title"),
      className: "min-w-48 whitespace-normal",
      render: (_value, report) => (
        <Link
          href={`/admin/reports/${report.id}`}
          className="font-medium underline-offset-4 hover:underline"
          onClick={(event) => event.stopPropagation()}
        >
          {report.title || t("Untitled report")}
        </Link>
      ),
    },
    {
      key: "status",
      title: t("Status"),
      render: (_value, report) => (
        <StatusTag
          status={report.status}
          label={report.status === STATUS.TODO ? undefined : t("Awaiting review")}
          isDark={isDark}
        />
      ),
    },
    {
      key: "severity",
      title: t("Severity"),
      render: (_value, report) => {
        const severity = getSeverityLevel(report.severity_level);
        return severity ? t(severity.label) : "—";
      },
    },
    {
      key: "address",
      title: t("Address"),
      className: "min-w-48 whitespace-normal",
      render: (_value, report) => report.detail_address || "—",
    },
    {
      key: "created",
      title: t("Created at"),
      render: (_value, report) => formattedDate(report.created_at),
    },
  ];

  return (
    <DataTable<IAreaReport>
      columns={columns}
      data={data?.data?.items ?? []}
      rowKey="id"
      loading={isLoading}
      error={error ? t("Could not load reports.") : null}
      onRetry={() => void refetch()}
      emptyTitle={t("No unhandled reports in this area")}
      onRowClick={(report) => router.push(`/admin/reports/${report.id}`)}
      pagination={{ page, pageSize: limit, total: data?.data?.total ?? 0, onPageChange, onPageSizeChange }}
    />
  );
}
