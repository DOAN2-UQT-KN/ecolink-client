import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { IArea } from "@/apis/area/models/area";
import { useAdminLayout } from "@/app/(pages)/(admin)/_context/AdminLayoutContext";
import { PILL_DOT } from "@/components/ui/Pill";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { AREA_RISK_TONE, AREA_SUGGESTION_TONE } from "@/constants/area";
import { Link, usePathname, useRouter, useSearchParams } from "@/libs/router";
import { cn } from "@/libs/utils";

import { summarizeAreas } from "./areaChartData";

// The natural height of each card (the top 5 with all five rows), so loading and loaded match.
const CARD_HEIGHT = ["min-h-[210px]", "min-h-[230px]", "min-h-[202px]"];
const GRID = "grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3";
const ROW =
  "col-span-3 grid min-h-6 grid-cols-subgrid items-center rounded-sm px-1 text-left text-xs hover:bg-muted focus-visible:outline-2 focus-visible:outline-foreground";
const FILTER_ROW = "cursor-pointer aria-pressed:bg-muted aria-pressed:font-semibold aria-pressed:ring-1 aria-pressed:ring-foreground aria-pressed:ring-inset";

export function AreaCharts({ areas, loading }: { areas: IArea[]; loading: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isDark = useAdminLayout().theme === "dark";

  if (loading) {
    return (
      <div className={GRID} aria-busy="true">
        {CARD_HEIGHT.map((height) => (
          <Skeleton key={height} className={cn("bg-muted", height)} />
        ))}
      </div>
    );
  }
  // The table already says that there are no areas.
  if (!areas.length) return null;

  const { risk, suggestion, mostUnhandled } = summarizeAreas(areas);
  const mostSuggested = Math.max(...suggestion.map((item) => item.count));
  const mostReports = mostUnhandled[0]?.unhandled_count ?? 0;

  const parts = (area: IArea) =>
    t("{{awaiting}} awaiting moderation, {{approved}} approved", {
      awaiting: area.awaiting_moderation_count,
      approved: area.approved_report_count,
    });

  // The same URL state as the table's selects; the active value clears itself.
  const filter = (key: "risk" | "suggestion", value: string) => {
    const params = new URLSearchParams(searchParams);
    if (params.get(key) === value) params.delete(key);
    else params.set(key, value);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return (
    <div className={GRID}>
      <ChartCard title={t("Areas by forecast risk")} className={CARD_HEIGHT[0]}>
        {/* A mouse shortcut: the legend below holds the keyboard and screen reader controls. */}
        <div className="flex h-6 gap-0.5" aria-hidden="true">
          {risk
            .filter((item) => item.count > 0)
            .map((item) => (
              <div
                key={item.value}
                title={`${t(item.label)}: ${item.count}`}
                onClick={() => filter("risk", item.value)}
                className={cn("min-w-1 cursor-pointer first:rounded-l-sm last:rounded-r-sm", PILL_DOT[AREA_RISK_TONE[item.value]])}
                style={{ flex: `${item.count} 1 0%` }}
              />
            ))}
        </div>
        <ul className="grid grid-cols-[auto_1fr_auto] gap-x-2 gap-y-1">
          {risk.map((item) => (
            <li key={item.value} className="contents">
              <button
                type="button"
                aria-pressed={searchParams.get("risk") === item.value}
                onClick={() => filter("risk", item.value)}
                className={cn(ROW, FILTER_ROW)}
              >
                <span className={cn("size-2.5 rounded-[2px]", PILL_DOT[AREA_RISK_TONE[item.value]])} aria-hidden="true" />
                <span>{t(item.label)}</span>
                <span className="text-right tabular-nums">{item.count}</span>
              </button>
            </li>
          ))}
        </ul>
      </ChartCard>

      <ChartCard title={t("Areas with the most unhandled reports")} className={CARD_HEIGHT[1]}>
        {mostUnhandled.length ? (
          <>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-hidden="true">
              {[
                ["bg-muted-foreground", t("Awaiting moderation")],
                ["bg-foreground", t("Approved_area")],
              ].map(([color, label]) => (
                <span key={color} className="inline-flex items-center gap-1.5">
                  <span className={cn("size-2.5 rounded-[2px]", color)} />
                  {label}
                </span>
              ))}
            </div>
            <ul className="grid grid-cols-[fit-content(60%)_minmax(0,1fr)_auto] gap-x-2 gap-y-1">
              {mostUnhandled.map((area) => (
                <li key={area.id} className="contents">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Link href={`/admin/areas/${area.id}`} aria-label={`${area.name}: ${area.unhandled_count}. ${parts(area)}`} className={ROW}>
                        <span className="[overflow-wrap:anywhere]">{area.name}</span>
                        <span className="flex h-4 gap-0.5" style={{ width: `${(area.unhandled_count / mostReports) * 100}%` }}>
                          <Segment count={area.awaiting_moderation_count} className="bg-muted-foreground" />
                          <Segment count={area.approved_report_count} className="bg-foreground" />
                        </span>
                        <span className="text-right font-semibold tabular-nums">{area.unhandled_count}</span>
                      </Link>
                    </TooltipTrigger>
                    {/* Portalled outside the admin theme wrapper, so it carries the theme itself. */}
                    <TooltipContent collisionPadding={8} className={cn(isDark && "dark")}>
                      {parts(area)}
                    </TooltipContent>
                  </Tooltip>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="flex flex-1 items-center justify-center text-center text-sm text-muted-foreground">
            {t("No area has unhandled reports.")}
          </p>
        )}
      </ChartCard>

      <ChartCard title={t("Areas by suggestion")} className={CARD_HEIGHT[2]}>
        <ul className="grid grid-cols-[fit-content(70%)_minmax(0,1fr)_auto] gap-x-2 gap-y-1">
          {suggestion.map((item) => (
            <li key={item.value} className="contents">
              <button
                type="button"
                aria-pressed={searchParams.get("suggestion") === item.value}
                onClick={() => filter("suggestion", item.value)}
                className={cn(ROW, FILTER_ROW)}
              >
                <span>{t(item.label)}</span>
                <span className="h-3" aria-hidden="true">
                  {item.count > 0 && (
                    <span
                      className={cn("block h-full min-w-0.5 rounded-r-sm", PILL_DOT[AREA_SUGGESTION_TONE[item.value]])}
                      style={{ width: `${(item.count / mostSuggested) * 100}%` }}
                    />
                  )}
                </span>
                <span className="text-right tabular-nums">{item.count}</span>
              </button>
            </li>
          ))}
        </ul>
      </ChartCard>
    </div>
  );
}

/** A part of a stacked bar; its number shows only when it fits, else it wraps out of sight. */
function Segment({ count, className }: { count: number; className: string }) {
  if (!count) return null;
  return (
    <span
      className={cn("flex min-w-0.5 flex-wrap justify-center overflow-hidden text-[11px] leading-4 text-background last:rounded-r-sm", className)}
      style={{ flex: `${count} 1 0%` }}
    >
      <span className="h-4 w-px" />
      <span className="px-0.5 tabular-nums">{count}</span>
    </span>
  );
}

function ChartCard({ title, className, children }: { title: string; className: string; children: ReactNode }) {
  return (
    <section className={cn("flex flex-col gap-3 rounded-[10px] border border-border bg-card p-4", className)}>
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}
