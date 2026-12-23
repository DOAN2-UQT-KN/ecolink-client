import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useRecomputeGridCells } from "@/apis/grid-cell/recomputeGridCells";
import { Button } from "@/components/ui/button";

import { DataTable } from "../grid-cells/_components/DataTable";
import { FormFilter } from "../grid-cells/_components/FormFilter";
import { GridCellDetailDialog } from "../grid-cells/_components/GridCellDetailDialog";
import { GridCellMap } from "../grid-cells/_components/GridCellMap";
import { GridCellProvider } from "../grid-cells/_context/GridCellContext";

/** Where reports really are, city-wide. Loaded lazily: it brings the map library. */
export default function ReportMapTab() {
  const { t } = useTranslation();
  const { mutate: recompute, isPending } = useRecomputeGridCells();
  const [view, setView] = useState<"map" | "table">("map");

  return (
    <GridCellProvider>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-md border border-border p-0.5">
            {(["map", "table"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={
                  view === v
                    ? "cursor-pointer rounded bg-primary px-3 py-1 text-sm font-medium text-primary-foreground"
                    : "cursor-pointer rounded px-3 py-1 text-sm text-muted-foreground"
                }
              >
                {v === "map" ? t("Map") : t("Table")}
              </button>
            ))}
          </div>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => recompute()}>
            {t("Recompute report figures")}
          </Button>
        </div>

        {view === "map" ? (
          <GridCellMap />
        ) : (
          <>
            <FormFilter />
            <DataTable />
          </>
        )}
        <GridCellDetailDialog />
      </div>
    </GridCellProvider>
  );
}
