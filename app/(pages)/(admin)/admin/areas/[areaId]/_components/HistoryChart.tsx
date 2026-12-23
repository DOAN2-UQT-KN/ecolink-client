import { useLayoutEffect, useRef } from "react";
import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { IGetAreaHistoryResponse } from "@/apis/area/models/area";
import { Link } from "@/libs/router";
import { cn } from "@/libs/utils";

import { areaListHref, NEW_TAB } from "./areaLinks";

type Months = NonNullable<IGetAreaHistoryResponse["data"]>["months"];

/** Integer ticks from 0, about four steps of 1, 2 or 5 × 10ⁿ. */
function axisTicks(max: number) {
  const rough = Math.max(max / 4, 1);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].find((factor) => factor * power >= rough)! * power;
  return Array.from({ length: Math.max(Math.ceil(max / step), 1) + 1 }, (_, index) => index * step);
}

/** Two columns per month; each one above 0 opens its list. Screen readers also get the figures as a table. */
export function HistoryChart({ areaId, months }: { areaId: number; months: Months }) {
  const { t, i18n } = useTranslation();
  // Vietnamese "short" months are still "Tháng 10", too wide for a month's slot.
  const shortMonth = (year: number, number: number) =>
    i18n.resolvedLanguage === "vi" ? `Th${number}` : new Date(year, number - 1).toLocaleDateString("en-US", { month: "short" });
  const series = [
    { key: "report_count", label: t("Verified reports"), color: "bg-muted-foreground", list: "reports", view: "verified", opens: "opens in a new tab" },
    { key: "cleanup_count", label: t("Cleanups_area"), color: "bg-foreground", list: "campaigns", view: "cleaned", opens: "opens the campaigns with a cleanup in a new tab" },
  ] as const;
  const max = Math.max(...months.flatMap((row) => [row.report_count, row.cleanup_count]));
  const ticks = axisTicks(max);
  const top = ticks[ticks.length - 1];
  // Wide enough that the two value labels of a month never touch; a long period then scrolls.
  const columnWidth = Math.max(16, String(max).length * 7 + 2);
  // Each column sits in a slot of at least 24 px, the smallest comfortable target.
  const monthWidth = Math.max(48, columnWidth * 2 + 10);

  // The latest months are the ones in view when the period does not fit.
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [months.length]);

  return (
    <section className="space-y-3 rounded-[10px] border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{t("Verified reports and cleanups per month")}</h3>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-hidden="true">
          {series.map((item) => (
            <span key={item.key} className="inline-flex items-center gap-1.5">
              <span className={cn("size-2.5 rounded-[2px]", item.color)} />
              {item.label}
            </span>
          ))}
        </div>
      </div>

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
        {t("Select a column to open its list in a new tab. Cleanups open the campaigns that had one; a campaign can have several.")}
      </p>

      <div className="flex gap-2">
        <div className="relative mt-5 h-48 shrink-0 text-xs tabular-nums text-muted-foreground" aria-hidden="true">
          {/* Takes the width of the widest tick. */}
          <span className="invisible">{top}</span>
          {ticks.map((tick) => (
            <span key={tick} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${(tick / top) * 100}%` }}>
              {tick}
            </span>
          ))}
        </div>
        <div
          ref={scroller}
          role="region"
          aria-label={t("Verified reports and cleanups per month")}
          tabIndex={0}
          className="min-w-0 flex-1 overflow-x-auto rounded-sm focus-visible:outline-2 focus-visible:outline-foreground"
        >
          <div style={{ minWidth: months.length * monthWidth }}>
            <div className="relative mt-5 h-48">
              {ticks.map((tick) => (
                <div key={tick} aria-hidden="true" className="absolute inset-x-0 border-t border-border" style={{ bottom: `${(tick / top) * 100}%` }} />
              ))}
              <div className="relative flex h-full">
                {months.map((row) => (
                  <div key={row.month} className="flex flex-1 justify-center">
                    {series.map((item) => {
                      const count = row[item.key];
                      const column = (
                        <div className={cn("relative rounded-t-sm", item.color)} style={{ width: columnWidth, height: `${(count / top) * 100}%` }}>
                          {count > 0 && (
                            <span aria-hidden="true" className="absolute bottom-full left-1/2 -translate-x-1/2 text-[11px] leading-4 tabular-nums">
                              {count}
                            </span>
                          )}
                        </div>
                      );
                      // The whole height of the slot is the target, so a short column is still easy to hit.
                      const slot = "flex h-full flex-1 items-end justify-center";
                      const label = `${row.month.split("-").reverse().join("/")}, ${item.label}: ${count}`;
                      return count > 0 ? (
                        <Link
                          key={item.key}
                          href={areaListHref(item.list, areaId, item.view, { month: row.month })}
                          {...NEW_TAB}
                          aria-label={`${label}, ${t(item.opens)}`}
                          title={label}
                          className={cn(slot, "rounded-sm hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground")}
                        >
                          {column}
                        </Link>
                      ) : (
                        <div key={item.key} className={slot} aria-hidden="true">
                          {column}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
            <div aria-hidden="true" className="flex pt-1 text-center text-[11px] leading-4 text-muted-foreground">
              {months.map((row) => {
                const [year, number] = row.month.split("-").map(Number);
                return (
                  <div key={row.month} className="flex-1">
                    <p className="whitespace-nowrap">{shortMonth(year, number)}</p>
                    <p>{year}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
