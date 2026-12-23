import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { IArea } from "@/apis/area/models/area";
import { CAMPAIGN_STATUS, CAMPAIGN_STATUS_LABEL } from "@/constants/campaignLifecycle";
import { Link } from "@/libs/router";
import { cn } from "@/libs/utils";

import { areaListHref, NEW_TAB } from "./areaLinks";

const LINK = "rounded-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-foreground";

/** Shown even at 0; other open statuses appear when the server counts any. */
const USUAL_STATUSES: number[] = [CAMPAIGN_STATUS.UPCOMING, CAMPAIGN_STATUS.ACTIVE, CAMPAIGN_STATUS.PENDING_COMPLETION];

interface Part {
  key: string;
  label: string;
  count: number;
  href: string;
  color: string;
}

/** What is open in the area now: unhandled reports and upcoming campaigns, each part a way to its list. */
export function AreaNowCharts({ area }: { area: IArea }) {
  const { t } = useTranslation();
  const byStatus = area.campaigns_by_status;
  const statuses = [...new Set([...USUAL_STATUSES, ...(byStatus ?? []).map((item) => item.status)])];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <NowCard
        id="area-section-reports"
        title={t("Unhandled reports")}
        total={area.unhandled_count}
        href={areaListHref("reports", area.id, "unhandled")}
        parts={[
          {
            key: "awaiting",
            label: t("Awaiting moderation"),
            count: area.awaiting_moderation_count,
            href: areaListHref("reports", area.id, "awaiting"),
            color: "bg-muted-foreground",
          },
          {
            key: "approved",
            label: t("Approved_area"),
            count: area.approved_report_count,
            href: areaListHref("reports", area.id, "approved"),
            color: "bg-foreground",
          },
        ]}
      />
      <NowCard
        id="area-section-campaigns"
        title={t("Upcoming campaigns")}
        total={area.upcoming_campaign_count}
        href={areaListHref("campaigns", area.id, "upcoming")}
        // A server that does not send the split leaves the total alone.
        parts={(byStatus ? statuses : []).map((status) => ({
          key: String(status),
          label: t(CAMPAIGN_STATUS_LABEL[status] ?? String(status)),
          count: byStatus?.find((item) => item.status === status)?.count ?? 0,
          href: areaListHref("campaigns", area.id, "upcoming", { status }),
          color: "bg-muted-foreground",
        }))}
      />
    </div>
  );
}

function NowCard({ id, title, total, href, parts }: { id: string; title: string; total: number; href: string; parts: Part[] }) {
  const { t } = useTranslation();
  const name = (label: string, count: number) => `${label}: ${count}, ${t("opens in a new tab")}`;
  const max = Math.max(...parts.map((part) => part.count), 1);

  return (
    <section id={id} tabIndex={-1} className="scroll-mt-20 space-y-3 rounded-[10px] border border-border bg-card p-4 focus-visible:outline-2 focus-visible:outline-foreground">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {total > 0 ? (
          <Link href={href} {...NEW_TAB} aria-label={name(title, total)} className={cn(LINK, "inline-flex min-h-8 items-center gap-1.5 px-2 text-2xl font-semibold tabular-nums")}>
            {total}
            <ExternalLink className="size-4" aria-hidden="true" />
          </Link>
        ) : (
          <span className="px-2 text-2xl font-semibold text-muted-foreground tabular-nums">0</span>
        )}
      </div>
      {parts.length > 0 && (
        <ul className="grid grid-cols-[fit-content(60%)_minmax(0,1fr)_auto_1rem] gap-x-3 gap-y-1">
          {parts.map((part) => {
            const content = (
              <>
                <span>{part.label}</span>
                <span className="h-3" aria-hidden="true">
                  {part.count > 0 && (
                    <span className={cn("block h-full min-w-0.5 rounded-r-sm", part.color)} style={{ width: `${(part.count / max) * 100}%` }} />
                  )}
                </span>
                <span className="text-right font-semibold tabular-nums">{part.count}</span>
                {part.count > 0 ? <ExternalLink className="size-4 text-muted-foreground" aria-hidden="true" /> : <span />}
              </>
            );
            const row = "col-span-4 grid min-h-8 grid-cols-subgrid items-center px-1 text-sm";
            return (
              <li key={part.key} className="contents">
                {part.count > 0 ? (
                  <Link href={part.href} {...NEW_TAB} aria-label={name(part.label, part.count)} className={cn(LINK, row)}>
                    {content}
                  </Link>
                ) : (
                  <span className={cn(row, "text-muted-foreground")}>{content}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
