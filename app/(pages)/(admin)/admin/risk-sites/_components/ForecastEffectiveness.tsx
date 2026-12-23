import { keepPreviousData } from "@tanstack/react-query";
import { Info } from "lucide-react";
import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { useGetForecastEffectiveness } from "@/apis/risk-site/getForecastEffectiveness";
import type { ForecastLevel, IForecastAnswer, IForecastRun, IForecastShareGroup } from "@/apis/risk-site/models/forecastEffectiveness";
import { AccessRefused } from "@/components/admin/shared/AccessRefused";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { AREA_RISK_LABELS } from "@/constants/area";
import { cn } from "@/libs/utils";
import { formattedDate } from "@/utils/formattedDate";

import { AreaRiskPill } from "../../_components/AreaSummary";
import { InfoTooltip } from "../../areas/[areaId]/_components/InfoTooltip";

/** `controls` is the place beside the page tabs where the forecast picker goes. */
export function ForecastEffectiveness({ controls }: { controls: HTMLElement | null }) {
  const { t, i18n } = useTranslation();
  const [selected, setSelected] = useState<string>();
  // Previous data keeps the forecast choice on screen while another one loads.
  const { data, isLoading, isPlaceholderData, error, refetch } = useGetForecastEffectiveness(selected, {
    placeholderData: keepPreviousData,
  });
  const result = data?.data;

  if (error?.status === 403) return <AccessRefused />;

  if (isLoading) return <Loading />;

  if (error || !result) {
    return (
      <div role="alert" className="space-y-3 rounded-md border border-border bg-card p-6 text-center">
        <p className="text-sm font-medium">{t("Could not load forecast effectiveness.")}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          // 404 is a version the server no longer knows: asking again would fail again.
          onClick={() => (selected && error?.status === 404 ? setSelected(undefined) : void refetch())}
        >
          {t("Retry")}
        </Button>
      </div>
    );
  }

  const { runs, version, reports, spots, answers, min_records } = result;

  if (!version || !reports || !spots || !answers) {
    return (
      <p className="rounded-md border border-border bg-card p-6 text-center text-sm text-muted-foreground">
        {t("No forecast has been published yet.")}
      </p>
    );
  }

  const shownVersion = selected ?? version;
  const run = runs.find((item) => item.version === shownVersion);
  const locale = i18n.resolvedLanguage === "vi" ? "vi-VN" : "en-US";
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const number = new Intl.NumberFormat(locale);
  const runLabel = (item: IForecastRun) =>
    [formattedDate(item.published_at, true), item.is_active ? t("In use now") : ""].filter(Boolean).join(" · ");

  const picker = (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 xl:justify-end">
      {run && (
        <p className="text-xs text-muted-foreground">
          {run.published_until
            ? t("Period: {{from}} to {{to}}", {
                from: formattedDate(run.published_at, true),
                to: formattedDate(run.published_until, true),
              })
            : t("Period: {{from}} until now", { from: formattedDate(run.published_at, true) })}
        </p>
      )}
      <div className="flex max-w-full items-center gap-2">
        <Label htmlFor="forecast-version" className="shrink-0">{t("Forecast")}</Label>
        <Select value={shownVersion} onValueChange={setSelected}>
          <SelectTrigger
            id="forecast-version"
            className="!h-auto min-h-10 w-fit min-w-0 bg-card py-2 text-left whitespace-normal *:data-[slot=select-value]:line-clamp-none"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" align="end" className="max-w-[calc(100vw-2rem)]">
            {runs.map((item) => (
              <SelectItem key={item.version} value={item.version}>
                {runLabel(item)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );

  return (
    <>
      {controls && createPortal(picker, controls)}
      {isPlaceholderData ? (
        <Loading />
      ) : (
        <div className="space-y-4">
          <Figures reports={reports} spots={spots} answers={answers} min={min_records} number={number} percent={percent} />
          <LevelCharts
            reports={reports}
            spots={spots}
            answers={answers}
            min={min_records}
            number={number}
            percent={percent}
          />
          <p className="flex gap-2 text-xs text-muted-foreground">
            <Info className="size-4 shrink-0" aria-hidden="true" />
            {t(
              "A hint, not a measure of accuracy: answers come mainly from places where residents were asked, and reports mainly from places where people are.",
            )}
          </p>
        </div>
      )}
    </>
  );
}

function Loading() {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-[104px] w-full bg-muted" />
        ))}
      </div>
      <Skeleton className="h-5 w-2/3 bg-muted" />
      <div className={CARDS}>
        {["", WIDE_CARD].map((className) => (
          <Skeleton key={className} className={cn("h-[324px] w-full bg-muted", className)} />
        ))}
      </div>
    </div>
  );
}

interface FigureProps {
  reports: IForecastShareGroup;
  spots: IForecastShareGroup;
  answers: IForecastAnswer[];
  min: number;
  number: Intl.NumberFormat;
  percent: Intl.NumberFormat;
}

/** The record counts behind the charts. */
function Figures({ reports, spots, answers, min, number, percent }: FigureProps) {
  const { t } = useTranslation();
  const high = spots.levels.find((item) => item.level === "high");
  const answered = answers.reduce((sum, item) => sum + item.record_count, 0);
  const trash = answers.reduce((sum, item) => sum + item.trash_count, 0);
  const figures = [
    { label: t("Forecast spots"), value: spots.record_count, note: "" },
    {
      label: t("High spots"),
      value: high?.count ?? 0,
      note: high?.share != null ? t("{{share}} of all spots", { share: percent.format(high.share) }) : "",
    },
    {
      label: t("Verified reports"),
      value: reports.record_count,
      note: reports.record_count < min ? t("{{min}} needed to compare", { min: number.format(min) }) : "",
    },
    {
      label: t("On-site answers"),
      value: answered,
      note: t("{{trash}} found trash", { trash: number.format(trash) }),
    },
  ];

  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {figures.map((figure) => (
        <div key={figure.label} className="flex flex-col gap-1 rounded-[10px] border border-border bg-card p-4">
          <dt className="text-sm text-muted-foreground">{figure.label}</dt>
          <dd className="text-2xl font-semibold tabular-nums">{number.format(figure.value)}</dd>
          {figure.note && <dd className="text-xs text-muted-foreground">{figure.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** The spots per level as a donut, then what was recorded at each level afterwards. */
function LevelCharts({ reports, spots, answers, min, number, percent }: FigureProps) {
  const { t } = useTranslation();
  const levels = answers.map((item) => item.level);
  const shareOf = (group: IForecastShareGroup, level: ForecastLevel) => group.levels.find((item) => item.level === level);
  const enoughReports = reports.record_count >= min;
  const highReports = shareOf(reports, "high")?.share;
  const highSpots = shareOf(spots, "high")?.share;
  const highAnswers = answers.find((item) => item.level === "high");

  // Said once here, so that the columns below only say what each of them lacks.
  const answersShort = answers.some((item) => item.share == null);
  const needs = { min: number.format(min) };
  const reading = [
    !enoughReports && answersShort
      ? t("Not enough data to judge the forecast yet. It needs at least {{min}} verified reports and {{min}} answers at each level.", needs)
      : !enoughReports
        ? t("Not enough data to judge the forecast yet. It needs at least {{min}} verified reports.", needs)
        : answersShort
          ? t("Not enough data to judge the forecast yet. It needs at least {{min}} answers at each level.", needs)
          : "",
    enoughReports && highReports != null && highSpots != null
      ? t("High spots are {{spots}} of all spots and got {{reports}} of later reports.", {
          spots: percent.format(highSpots),
          reports: percent.format(highReports),
        })
      : "",
    highAnswers?.share != null
      ? t("At High spots, {{share}} of {{total}} answers found trash.", {
          share: percent.format(highAnswers.share),
          total: number.format(highAnswers.record_count),
        })
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  const spotRows = levels.map((level) => {
    const item = shareOf(spots, level);
    return { level, count: item?.count ?? 0, share: item?.share ?? null };
  });
  const spotParts = spotRows.flatMap(({ level, share }) => (share != null ? [{ level, share }] : []));
  const spotSummary = spotParts.map((part) => `${t(AREA_RISK_LABELS[part.level])} ${percent.format(part.share)}`).join(", ");

  return (
    <>
      <p className="text-sm text-muted-foreground">{reading}</p>
      <div className={CARDS}>
        <ChartCard title={t("All spots")} info={t("Forecast spots at the level divided by all forecast spots.")}>
          <Ring className="mx-auto size-40" label={`${t("All spots")}: ${spotSummary}`} parts={spotParts}>
            <span className="text-2xl font-semibold tabular-nums">{number.format(spots.record_count)}</span>
            <span className="text-xs text-muted-foreground">{t("spots")}</span>
          </Ring>
          <ul className="space-y-1">
            {spotRows.map(({ level, count, share }) => (
              <li key={level} className="grid min-h-6 grid-cols-[1fr_auto_3.5rem] items-center gap-2 text-sm tabular-nums">
                <span>
                  <AreaRiskPill level={level} />
                </span>
                <span className="text-right text-muted-foreground">
                  {t("{{value}} spots", { count, value: number.format(count) })}
                </span>
                <span className="text-right font-semibold">{share != null ? percent.format(share) : ""}</span>
              </li>
            ))}
          </ul>
        </ChartCard>

        <ChartCard
          title={t("Residents' answers")}
          note={t("Do places the AI rated high risk really have more trash?")}
          info={t("For each level, the answers that found trash divided by all answers at spots of that level.")}
          className={WIDE_CARD}
        >
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-hidden="true">
            {[
              ["bg-red-500", t("Trash found")],
              ["bg-emerald-500", t("No trash")],
            ].map(([color, label]) => (
              <span key={color} className="inline-flex items-center gap-1.5">
                <span className={cn("size-2.5 rounded-[2px]", color)} />
                {label}
              </span>
            ))}
          </div>
          <ul className="grid flex-1 grid-cols-[auto_minmax(0,1fr)] content-around gap-x-3 gap-y-4 tabular-nums">
            {answers.map(({ level, share, record_count: answered, trash_count }) => {
              const counts = {
                count: answered,
                value: number.format(answered),
                trash: number.format(trash_count),
                none: number.format(answered - trash_count),
              };
              // Rounded once, so that the two percentages always add up to 100.
              const yes = share == null ? null : Math.round(share * 1000) / 1000;
              return (
                <li key={level} className="col-span-full grid min-h-14 grid-cols-subgrid items-center">
                  <span>
                    <AreaRiskPill level={level} />
                  </span>
                  {yes == null ? (
                    <span className="text-sm text-muted-foreground">
                      {t("Only {{value}} answers so far: {{trash}} yes, {{none}} no. {{missing}} more needed", {
                        ...counts,
                        missing: number.format(min - answered),
                      })}
                    </span>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex h-7 overflow-hidden rounded-r-sm" aria-hidden="true">
                        <span className="bg-red-500" style={{ width: `${yes * 100}%` }} />
                        <span className="bg-emerald-500" style={{ width: `${(1 - yes) * 100}%` }} />
                      </div>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <p className="flex flex-wrap gap-x-3 text-sm font-semibold">
                          <span>{t("{{share}} found trash", { share: percent.format(yes) })}</span>
                          <span>{t("{{share}} did not", { share: percent.format(1 - yes) })}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">{t("{{trash}} yes, {{none}} no", counts)}</p>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </ChartCard>
      </div>
    </>
  );
}

const CARDS = "grid grid-cols-1 gap-4 xl:grid-cols-3";
const WIDE_CARD = "xl:col-span-2";
const RING_STROKE: Record<ForecastLevel, string> = {
  high: "stroke-red-500",
  medium: "stroke-amber-500",
  low: "stroke-emerald-500",
};

function ChartCard({ title, note, info, className, children }: {
  title: string;
  note?: string;
  info: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("flex flex-col gap-3 rounded-[10px] border border-border bg-card p-4", className)}>
      <div className="space-y-1">
        <h3 className="flex items-center gap-1 text-sm font-semibold">
          {title}
          <InfoTooltip label={title} text={info} />
        </h3>
        {note && <p className="text-xs text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  );
}

/** Each part is an arc from 12 o'clock, clockwise; with no parts only the track shows. */
function Ring({ parts, label, className, children }: {
  parts: { level: ForecastLevel; share: number }[];
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const shown = parts.filter((part) => part.share > 0);
  // In percent of the circle; a lone slice has nothing to be told apart from.
  const gap = shown.length > 1 ? 0.8 : 0;

  return (
    <div className={cn("relative aspect-square", className)}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label={label}>
        <circle cx="50" cy="50" r="44" fill="none" strokeWidth="10" className="stroke-muted" />
        {shown.map((part, index) => {
          const start = shown.slice(0, index).reduce((sum, item) => sum + item.share * 100, 0);
          const length = Math.max(part.share * 100 - gap, 0.4);
          return (
            <circle
              key={part.level}
              cx="50"
              cy="50"
              r="44"
              fill="none"
              strokeWidth="10"
              pathLength={100}
              strokeDasharray={part.share < 1 ? `${length} ${100 - length}` : undefined}
              strokeDashoffset={-start}
              className={RING_STROKE[part.level]}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}
