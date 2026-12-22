import { keepPreviousData } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { useGetForecastEffectiveness } from "@/apis/risk-site/getForecastEffectiveness";
import type { ForecastLevel, IForecastRun } from "@/apis/risk-site/models/forecastEffectiveness";
import { AccessRefused } from "@/components/admin/shared/AccessRefused";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AREA_RISK_LABELS } from "@/constants/area";
import { formattedDate } from "@/utils/formattedDate";

export function ForecastEffectiveness() {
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
  const percent = new Intl.NumberFormat(i18n.resolvedLanguage === "vi" ? "vi-VN" : "en-US", {
    style: "percent",
    maximumFractionDigits: 1,
  });
  const share = (value: number | null | undefined, count: number) =>
    value == null ? t("Not enough data ({{count}} of {{min}} records)", { count, min: min_records }) : percent.format(value);
  const runLabel = (item: IForecastRun) =>
    [item.version, formattedDate(item.published_at), item.is_active ? t("In use now") : ""].filter(Boolean).join(" · ");

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Label htmlFor="forecast-version">{t("Forecast")}</Label>
          <Select value={shownVersion} onValueChange={setSelected}>
            <SelectTrigger id="forecast-version" className="w-full max-w-sm bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {runs.map((item) => (
                <SelectItem key={item.version} value={item.version}>
                  {runLabel(item)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {run && (
          <p className="text-sm text-muted-foreground">
            {run.published_until
              ? t("Judged on the period from {{from}} until the next forecast was published on {{to}}.", {
                  from: formattedDate(run.published_at, true),
                  to: formattedDate(run.published_until, true),
                })
              : t("Judged on the period from {{from}} until now. No newer forecast has been published.", {
                  from: formattedDate(run.published_at, true),
                })}
          </p>
        )}
      </div>

      <p className="rounded-md border border-border bg-card p-4 text-sm font-medium">
        {t(
          "Keep in mind: answers come mainly from places where residents were asked, and reports mainly from places where people are. Treat these figures as hints, not as proof of how often the forecast is right.",
        )}
      </p>

      {isPlaceholderData ? (
        <Loading />
      ) : (
        <>
          <Section
            title={t("Where later reports appeared")}
            description={t(
              "Of the verified reports created in this period, the share that fell on spots of each forecast level. Compare it with the share of all spots at that level: the forecast points the right way when High spots get a larger share of reports than their share of all spots.",
            )}
            headers={[t("Share of later reports"), t("Share of all spots")]}
            rows={reports.levels.map(({ level, share: value }) => ({
              level,
              cells: [
                share(value, reports.record_count),
                share(spots.levels.find((item) => item.level === level)?.share, spots.record_count),
              ],
            }))}
          >
            <p>{t("Based on {{count}} verified reports", { count: reports.record_count })}</p>
            <p>{t("Based on {{count}} forecast spots", { count: spots.record_count })}</p>
            <p>
              {t(
                "Reports prompted by this forecast are left out, so the forecast cannot confirm itself. Reports outside the forecast grid are not counted.",
              )}
            </p>
          </Section>

          <Section
            title={t("What residents found on site")}
            description={t("Of the on-site answers at spots of each forecast level, the share that said there is trash.")}
            headers={[t("Share of answers that found trash")]}
            rows={answers.map((answer) => ({
              level: answer.level,
              cells: [
                <>
                  {share(answer.share, answer.record_count)}
                  {answer.share != null && (
                    <span className="block text-xs text-muted-foreground">
                      {t("{{trash}} of {{count}} answers found trash", {
                        trash: answer.trash_count,
                        count: answer.record_count,
                      })}
                    </span>
                  )}
                </>,
              ],
            }))}
          />
        </>
      )}
    </div>
  );
}

function Loading() {
  return (
    <div className="space-y-3" aria-busy="true">
      <Skeleton className="h-10 w-full max-w-sm bg-muted" />
      <Skeleton className="h-40 w-full bg-muted" />
      <Skeleton className="h-40 w-full bg-muted" />
    </div>
  );
}

function Section({
  title,
  description,
  headers,
  rows,
  children,
}: {
  title: string;
  description: string;
  headers: string[];
  rows: Array<{ level: ForecastLevel; cells: ReactNode[] }>;
  children?: ReactNode;
}) {
  const { t } = useTranslation();

  return (
    <section className="space-y-3">
      <h3 className="font-display-4 font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
      <div className="rounded-md border border-border bg-card p-2">
        <Table aria-label={title}>
          <TableHeader>
            <TableRow>
              <TableHead scope="col" className="whitespace-normal">
                {t("Forecast level")}
              </TableHead>
              {headers.map((header) => (
                <TableHead key={header} scope="col" className="whitespace-normal">
                  {header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.level}>
                <TableHead scope="row">{t(AREA_RISK_LABELS[row.level])}</TableHead>
                {row.cells.map((cell, index) => (
                  <TableCell key={headers[index]} className="whitespace-normal tabular-nums">
                    {cell}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {children && <div className="space-y-1 text-sm text-muted-foreground">{children}</div>}
    </section>
  );
}
