import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TbScanEye } from "react-icons/tb";

import type { IGridCell } from "@/apis/grid-cell/models/gridCell";
import { useAdminLayout } from "@/app/(pages)/(admin)/_context/AdminLayoutContext";
import {
  DataTable as SharedDataTable,
  type DataTableColumn,
} from "@/components/admin/shared/DataTable";
import { Link } from "@/libs/router";
import { cn } from "@/libs/utils";
import { formattedDate } from "@/utils/formattedDate";
import { useGridCellContext } from "../_context/GridCellContext";
import { useOpenCell } from "./GridCellDetailDialog";

export function DataTable() {
  const { t } = useTranslation();
  const {
    cells,
    loading,
    failed,
    forbidden,
    onRetry,
    pagination,
    total,
    onPageChange,
    onPageSizeChange,
  } = useGridCellContext();
  const openCell = useOpenCell();
  const { theme } = useAdminLayout();
  const isDark = theme === "dark";
  const muted = isDark ? "text-zinc-400" : "text-zinc-600";

  const columns: DataTableColumn<IGridCell>[] = useMemo(
    () => [
      {
        key: "place",
        title: t("Place"),
        className: "min-w-[220px] text-left whitespace-normal",
        render: (_, record) => (
          <div className="flex flex-col">
            {record.area ? (
              <Link
                href={`/admin/areas/${record.area.id}`}
                className="font-medium underline-offset-4 hover:underline"
              >
                {record.area.name}
              </Link>
            ) : null}
            <span className={cn("text-xs", muted)}>
              {record.center_lat.toFixed(5)}, {record.center_lng.toFixed(5)}
            </span>
          </div>
        ),
      },
      {
        key: "submitted",
        title: t("Reports"),
        className: "w-28 text-center",
        render: (_, record) => (
          <span className="tabular-nums font-medium">
            {record.submitted_count}
          </span>
        ),
      },
      {
        key: "verified",
        title: t("Verified"),
        className: "w-28 text-center",
        render: (_, record) => (
          <span className="tabular-nums">{record.verified_count}</span>
        ),
      },
      {
        key: "last_report",
        title: t("Latest report"),
        className: "w-40 text-center",
        render: (_, record) => (
          <span className={cn("text-sm", muted)}>
            {record.last_report_at ? formattedDate(record.last_report_at) : ""}
          </span>
        ),
      },
      {
        key: "cleanups",
        title: t("Cleanups"),
        className: "w-28 text-center",
        render: (_, record) => (
          <span className="tabular-nums">{record.cleanup_count}</span>
        ),
      },
      {
        key: "last_cleaned",
        title: t("Latest cleanup"),
        className: "w-40 text-center",
        render: (_, record) => (
          <span className={cn("text-sm", muted)}>
            {record.last_cleaned_at
              ? formattedDate(record.last_cleaned_at)
              : ""}
          </span>
        ),
      },
      {
        key: "action",
        title: t("Action"),
        className: "w-28 text-center",
        sticky: "right",
        render: (_, record) => (
          <button
            type="button"
            title={t("See more")}
            aria-label={t("See more")}
            onClick={() => openCell(record.cell_key)}
            className={cn(
              "inline-flex cursor-pointer rounded-md border px-1.5 py-1.5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-foreground",
              isDark
                ? "border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-blue-300"
                : "border-zinc-300 text-zinc-700 hover:bg-zinc-100 hover:text-blue-700",
            )}
          >
            <TbScanEye className="size-5" />
          </button>
        ),
      },
    ],
    [isDark, muted, openCell, t],
  );

  return (
    <SharedDataTable
      columns={columns}
      data={cells}
      loading={loading}
      error={
        forbidden ? t("You do not have access to this data") : failed ? t("Could not load reported spots.") : null
      }
      onRetry={forbidden ? undefined : onRetry}
      rowKey="cell_key"
      emptyTitle={t("No reported spots yet")}
      emptyDescription={t(
        "A spot appears after the first report is submitted there.",
      )}
      pagination={{
        page: pagination.current,
        pageSize: pagination.pageSize,
        total,
        onPageChange,
        onPageSizeChange,
      }}
    />
  );
}
