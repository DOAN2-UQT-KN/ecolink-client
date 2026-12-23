import { useTranslation } from "react-i18next";

import { ExternalLink } from "lucide-react";

import { useGetGridCell } from "@/apis/grid-cell/getGridCell";
import { AREA_CLEANUP_OUTCOME_LABELS } from "@/constants/area";
import type { CleanupOutcome } from "@/apis/area/models/area";
import { Link } from "@/libs/router";
import { formattedDate } from "@/utils/formattedDate";

import { NEW_TAB } from "../../areas/[areaId]/_components/areaLinks";
import { LoadError } from "./mapBase";

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function NewTabMark() {
  const { t } = useTranslation();
  return (
    <>
      <ExternalLink className="ml-1.5 inline size-3.5 align-text-top text-muted-foreground" aria-hidden="true" />
      <span className="sr-only">, {t("opens in a new tab")}</span>
    </>
  );
}

/** Body of the spot dialog. */
export function GridCellDetail({ cellKey }: { cellKey: string }) {
  const { t } = useTranslation();
  const { data, isLoading, error, refetch } = useGetGridCell(cellKey);
  const detail = data?.data;

  return (
    <div className="space-y-4">
      {isLoading ? <p>{t("Loading...")}</p> : null}
      {/* 400: a key of the wrong shape, from a hand-edited link. */}
      {error?.status === 404 || error?.status === 400 ? <p role="alert">{t("Reported spot not found")}</p> : null}
      {error && error.status !== 404 && error.status !== 400 ? (
        <LoadError message={t("Could not load this spot.")} status={error.status} onRetry={() => void refetch()} />
      ) : null}
      {detail ? (
        <>
          <div className="space-y-2">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-md border border-border bg-card px-3 py-2 sm:grid-cols-4">
              <Stat label={t("Reports")} value={detail.cell.submitted_count} />
              <Stat label={t("Verified")} value={detail.cell.verified_count} />
              <Stat label={t("Cleanups")} value={detail.cell.cleanup_count} />
              <Stat
                label={t("Latest cleanup")}
                value={detail.cell.last_cleaned_at ? formattedDate(detail.cell.last_cleaned_at, true) : ""}
              />
            </dl>
            <p className="text-xs text-muted-foreground">
              {t("Centre")}: {detail.cell.center_lat.toFixed(5)}, {detail.cell.center_lng.toFixed(5)} ·{" "}
              {t("{{size}} m square", { size: detail.cell.grid_size_m })}
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="text-sm font-semibold">{t("Cleanup history")}</h2>
            <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-center text-muted-foreground">
                    <th className="p-2 sm:p-3 text-left">{t("Campaign")}</th>
                    <th className="p-2 sm:p-3">{t("Cleaned at")}</th>
                    <th className="p-2 sm:p-3">{t("Outcome")}</th>
                    <th className="p-2 sm:p-3">{t("Reports")}</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.cleanups.length === 0 ? (
                    <tr>
                      <td className="p-2 sm:p-3" colSpan={4}>
                        {t("No cleanups recorded yet.")}
                      </td>
                    </tr>
                  ) : (
                    detail.cleanups.map((c) => (
                      <tr key={c.id} className="border-t border-border text-center">
                        <td className="p-2 sm:p-3 text-left">
                          <Link
                            href={`/campaigns/${c.campaign_id}`}
                            {...NEW_TAB}
                            className="font-medium underline underline-offset-4"
                          >
                            {t("Open campaign")}
                            <NewTabMark />
                          </Link>
                        </td>
                        <td className="p-2 sm:p-3">{formattedDate(c.cleaned_at, true)}</td>
                        <td className="p-2 sm:p-3">
                          {t(AREA_CLEANUP_OUTCOME_LABELS[c.outcome as CleanupOutcome] ?? c.outcome)}
                        </td>
                        <td className="p-2 sm:p-3 tabular-nums">{c.report_count}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-semibold">{t("Reports at this spot")}</h2>
            <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-center text-muted-foreground">
                    <th className="p-2 sm:p-3 text-left">{t("Title")}</th>
                    <th className="p-2 sm:p-3">{t("Verified")}</th>
                    <th className="p-2 sm:p-3">{t("Created")}</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.reports.map((r) => (
                    <tr key={r.id} className="border-t border-border text-center">
                      <td className="p-2 sm:p-3 text-left">
                        <Link
                          href={`/admin/reports/${r.id}`}
                          {...NEW_TAB}
                          className="underline-offset-4 [overflow-wrap:anywhere] hover:underline"
                        >
                          {r.title || t("Untitled report")}
                          <NewTabMark />
                        </Link>
                      </td>
                      <td className="p-2 sm:p-3">
                        {r.is_verify ? (
                          <>
                            <span aria-hidden="true">✓</span>
                            <span className="sr-only">{t("Verified")}</span>
                          </>
                        ) : null}
                      </td>
                      <td className="p-2 sm:p-3">{formattedDate(r.created_at, true)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
