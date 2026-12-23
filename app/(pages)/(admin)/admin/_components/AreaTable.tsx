import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import type { IArea, IAreaCounts } from "@/apis/area/models/area";
import { DataTable, type DataTableColumn } from "@/components/admin/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AREA_RISK_LABELS, AREA_SUGGESTION_LABELS } from "@/constants/area";
import { Link, usePathname, useRouter, useSearchParams } from "@/libs/router";
import { fold } from "@/utils/foldText";

import { AreaRiskPill, AreaSuggestionLink } from "./AreaSummary";

type Row = IArea | (IAreaCounts & { id: "outside" });

interface AreaTableProps {
  areas: IArea[];
  outside?: IAreaCounts;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function AreaTable({ areas, outside, loading, error, onRetry }: AreaTableProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const paramsRef = useRef(searchParams);
  useEffect(() => {
    paramsRef.current = searchParams;
  }, [searchParams]);

  const urlSearch = searchParams.get("search") ?? "";
  const riskParam = searchParams.get("risk") ?? "";
  const suggestionParam = searchParams.get("suggestion") ?? "";
  const risk = Object.keys(AREA_RISK_LABELS).includes(riskParam) ? riskParam : "all";
  const suggestion = Object.keys(AREA_SUGGESTION_LABELS).includes(suggestionParam) ? suggestionParam : "all";

  const setParam = (key: string, value: string) => {
    const params = new URLSearchParams(paramsRef.current);
    if (value && value !== "all") params.set(key, value);
    else params.delete(key);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  // The input keeps its own state: a controlled input bound to the URL loses the caret.
  const [search, setSearch] = useState(urlSearch);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Back, Forward or a link can change the URL under the input.
  const [seenUrlSearch, setSeenUrlSearch] = useState(urlSearch);
  if (seenUrlSearch !== urlSearch) {
    setSeenUrlSearch(urlSearch);
    setSearch(urlSearch);
  }
  // A pending write must not pull the user back here after they leave.
  useEffect(() => () => clearTimeout(timer.current), []);

  const onSearch = (value: string) => {
    setSearch(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setParam("search", value), 300);
  };

  const clearFilters = () => {
    clearTimeout(timer.current);
    setSearch("");
    router.replace(pathname, { scroll: false });
  };

  const filtering = Boolean(fold(search)) || risk !== "all" || suggestion !== "all";

  const rows = useMemo<Row[]>(() => {
    if (filtering) {
      const needle = fold(search);
      return areas.filter(
        (area) =>
          fold(area.name).includes(needle) &&
          (risk === "all" || area.risk_level === risk) &&
          (suggestion === "all" || area.suggestion === suggestion),
      );
    }
    // Without any area, a row of zeros is "no data", not a table.
    if (!outside || (!areas.length && !outside.unhandled_count && !outside.upcoming_campaign_count)) return areas;
    return [...areas, { ...outside, id: "outside" }];
  }, [areas, outside, filtering, search, risk, suggestion]);

  const columns: DataTableColumn<Row>[] = [
    {
      key: "name",
      title: t("Area"),
      sticky: "left",
      className: "min-w-36 max-w-44 whitespace-normal sm:max-w-none md:w-[28%]",
      render: (_value, row) =>
        row.id === "outside" ? (
          <span className="text-muted-foreground">{t("Outside listed areas")}</span>
        ) : (
          <Link href={`/admin/areas/${row.id}`} className="rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
            {row.name}
          </Link>
        ),
    },
    {
      key: "risk",
      title: t("Forecast risk"),
      className: "text-center md:w-40",
      render: (_value, row) => (row.id === "outside" ? null : <AreaRiskPill level={row.risk_level} />),
    },
    {
      key: "unhandled",
      title: t("Unhandled reports"),
      className: "text-center tabular-nums md:w-60",
      render: (_value, row) => (
        <>
          <p className={row.unhandled_count ? "font-semibold" : "text-muted-foreground"}>{row.unhandled_count}</p>
          {row.unhandled_count > 0 && (
            <p className="text-xs text-muted-foreground">
              {t("{{awaiting}} awaiting moderation, {{approved}} approved", {
                awaiting: row.awaiting_moderation_count,
                approved: row.approved_report_count,
              })}
            </p>
          )}
        </>
      ),
    },
    {
      key: "campaigns",
      title: t("Upcoming campaigns"),
      className: "text-center tabular-nums md:w-44",
      render: (_value, row) => (
        <span className={row.upcoming_campaign_count ? "font-semibold" : "text-muted-foreground"}>
          {row.upcoming_campaign_count}
        </span>
      ),
    },
    {
      key: "suggestion",
      title: t("Suggestion"),
      render: (_value, row) => (row.id === "outside" ? null : <AreaSuggestionLink area={row} />),
    },
  ];

  const selects = [
    { key: "risk", label: t("Risk level"), value: risk, options: AREA_RISK_LABELS },
    { key: "suggestion", label: t("Suggestion"), value: suggestion, options: AREA_SUGGESTION_LABELS },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 rounded-[10px] border border-border bg-card p-4 md:grid-cols-3">
        <Field>
          <FieldLabel htmlFor="area-search" className="text-sm font-medium">
            {t("Search")}
          </FieldLabel>
          <Input
            id="area-search"
            type="search"
            className="h-10 !border !border-input"
            placeholder={t("Search areas")}
            value={search}
            onChange={(event) => onSearch(event.target.value)}
          />
        </Field>
        {selects.map((select) => (
          <Field key={select.key}>
            <FieldLabel htmlFor={`area-${select.key}`} className="text-sm font-medium">
              {select.label}
            </FieldLabel>
            <Select value={select.value} onValueChange={(value) => setParam(select.key, value)}>
              <SelectTrigger id={`area-${select.key}`} className="!h-10 w-full !border !border-input">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("All")}</SelectItem>
                {Object.entries(select.options).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {t(label)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        ))}
      </div>

      <DataTable<Row>
        columns={columns}
        data={rows}
        rowKey="id"
        stickyHeader
        // The header can only stick inside the element that scrolls, so from md up the table scrolls itself.
        className="md:[&_[data-slot=table-container]]:max-h-[calc(100dvh-8rem)] [&_[data-slot=table-container]]:scroll-pt-10 [&_thead]:z-20"
        loading={loading}
        error={error}
        onRetry={onRetry}
        emptyTitle={filtering ? t("No area matches your search or filters") : t("No areas to show yet")}
        emptyAction={
          filtering ? (
            <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
              {t("Clear filters")}
            </Button>
          ) : undefined
        }
      />
    </div>
  );
}
