import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import MapGL, {
  Layer,
  NavigationControl,
  Source,
  type MapLayerMouseEvent,
  type MapRef,
} from "react-map-gl/maplibre";
import type { FeatureCollection, Point, Polygon } from "geojson";
import "maplibre-gl/dist/maplibre-gl.css";

import { useGetAreaRiskCells } from "@/apis/area/getAreaRiskCells";
import { useGetGridCells } from "@/apis/grid-cell/getGridCells";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { AREA_RISK_LABELS, AREA_SPOT_STATUS_LABELS } from "@/constants/area";
import { cn } from "@/libs/utils";

import { GridCellDetailDialog, useOpenCell } from "../../../grid-cells/_components/GridCellDetailDialog";
import {
  hideBaseMapIcons,
  LoadError,
  MAP_STYLE,
  squareOf,
  TEXT_FONT,
  useMapFailure,
} from "../../../grid-cells/_components/mapBase";

// Map paint cannot read CSS tokens. Red and amber are the risk tags' hues; reports are blue circles,
// so shape tells the two layers apart even without colour.
const HIGH = "#dc2626";
const MEDIUM = "#f59e0b";
const REPORT = "#1d4ed8";

const FORECAST_FILL = "area-forecast-fill";
const FORECAST_LINE = "area-forecast-line";
const FORECAST_TEXT = "area-forecast-status";
const REPORT_SQUARE = "area-report-square";
const REPORT_DOT = "area-report-dot";
const REPORT_COUNT = "area-report-count";

const CHECKBOX = "data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary";

export default function AreaMap({ areaId }: { areaId: string }) {
  const { t } = useTranslation();
  const mapRef = useRef<MapRef>(null);
  const fitted = useRef(false);
  const tiles = useMapFailure();
  const [ready, setReady] = useState(false);
  const [show, setShow] = useState({ forecast: true, reports: true });
  const [spotKey, setSpotKey] = useState<string | null>(null);
  const openCell = useOpenCell();

  const forecast = useGetAreaRiskCells(areaId);
  // shortcut: one page of 500 (the server's limit); page through if an area ever has more spots.
  const reports = useGetGridCells({ page: 1, limit: 500, sort: "submitted", area_id: Number(areaId) });
  const spots = useMemo(() => forecast.data?.data?.items ?? [], [forecast.data]);
  const cells = useMemo(() => reports.data?.data?.items ?? [], [reports.data]);
  const version = forecast.data?.data?.version;
  const size = forecast.data?.data?.grid_size_m ?? 250;
  const loading = forecast.isLoading || reports.isLoading;
  const spot = show.forecast ? spots.find((item) => item.cell_key === spotKey) : undefined;

  const spotData = useMemo<FeatureCollection<Polygon>>(
    () => ({
      type: "FeatureCollection",
      features: (show.forecast ? spots : []).map((item) => ({
        type: "Feature",
        properties: {
          key: item.cell_key,
          tier: item.tier,
          label: item.status === "unanswered" ? "" : t(AREA_SPOT_STATUS_LABELS[item.status]),
        },
        geometry: { type: "Polygon", coordinates: [squareOf(item.latitude, item.longitude, size)] },
      })),
    }),
    [spots, size, show.forecast, t],
  );
  const shownCells = useMemo(() => (show.reports ? cells : []), [cells, show.reports]);
  const dotData = useMemo<FeatureCollection<Point>>(
    () => ({
      type: "FeatureCollection",
      features: shownCells.map((cell) => ({
        type: "Feature",
        properties: { key: cell.cell_key, count: String(cell.submitted_count) },
        geometry: { type: "Point", coordinates: [cell.center_lng, cell.center_lat] },
      })),
    }),
    [shownCells],
  );
  const squareData = useMemo<FeatureCollection<Polygon>>(
    () => ({
      type: "FeatureCollection",
      features: shownCells.map((cell) => ({
        type: "Feature",
        properties: { key: cell.cell_key },
        geometry: { type: "Polygon", coordinates: [squareOf(cell.center_lat, cell.center_lng, cell.grid_size_m)] },
      })),
    }),
    [shownCells],
  );

  useEffect(() => {
    if (fitted.current || !ready || loading) return;
    const points: [number, number][] = [
      ...spots.map((item): [number, number] => [item.longitude, item.latitude]),
      ...cells.map((cell): [number, number] => [cell.center_lng, cell.center_lat]),
    ];
    if (!points.length || !mapRef.current) return;
    const lngs = points.map(([lng]) => lng);
    const lats = points.map(([, lat]) => lat);
    mapRef.current.fitBounds(
      [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ],
      { padding: 40, maxZoom: 16, duration: 0 },
    );
    fitted.current = true;
  }, [ready, loading, spots, cells]);

  const onClick = (event: MapLayerMouseEvent) => {
    const feature = event.features?.[0];
    const key = feature ? String(feature.properties?.key ?? "") : null;
    if (feature && (feature.layer.id === REPORT_DOT || feature.layer.id === REPORT_SQUARE)) {
      if (key) openCell(key);
    } else {
      setSpotKey(key);
    }
  };

  const retryTiles = () => {
    fitted.current = false;
    setReady(false);
    tiles.retry();
  };

  const high = spots.filter((item) => item.tier === "high").length;
  const legend = [
    {
      name: "forecast" as const,
      title: t("AI forecast"),
      ok: !forecast.error && !loading,
      items: [
        { label: t("High ({{count}})", { count: high }), swatch: "rounded-[2px] border-2 border-red-600 bg-red-600/45" },
        {
          label: t("Medium ({{count}})", { count: spots.length - high }),
          swatch: "rounded-[2px] border border-amber-500 bg-amber-500/25",
        },
        ...(spots.some((item) => item.status !== "unanswered")
          ? [{ label: t("Checked on site (thick dark edge)"), swatch: "rounded-[2px] border-2 border-foreground" }]
          : []),
      ],
      empty: version === null ? t("There is no forecast yet.") : !spots.length ? t("No high or medium spot in this area.") : "",
    },
    {
      name: "reports" as const,
      title: t("Real reports"),
      ok: !reports.error && !loading,
      items: [{ label: t("Reported spots ({{count}})", { count: cells.length }), swatch: "rounded-full bg-blue-700" }],
      empty: !cells.length ? t("No report in this area yet.") : "",
    },
  ];
  const nothing = !loading && !spots.length && !cells.length;

  return (
    <section className="space-y-3 rounded-[10px] border border-border bg-card p-4 [--ring:var(--primary)]" aria-labelledby="area-map-title">
      <div className="space-y-1">
        <h3 id="area-map-title" className="font-display-4 font-semibold">
          {t("Forecast and real reports on the map")}
        </h3>
        <p className="text-sm text-muted-foreground">
          {t("Clean up first where a high forecast has reports, ask residents to check where it has none, and treat reports outside the coloured squares as places the AI missed or rated low.")}
        </p>
      </div>

      {forecast.error && <LoadError message={t("Could not load the forecast spots.")} onRetry={() => void forecast.refetch()} />}
      {reports.error && <LoadError message={t("Could not load reported spots.")} onRetry={() => void reports.refetch()} />}
      {tiles.failed && <LoadError message={t("The background map did not load completely.")} onRetry={retryTiles} />}

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-x-10">
        {legend.map((layer) => (
          <div key={layer.name} className="space-y-1 text-sm">
            <label className="flex min-h-6 cursor-pointer items-center gap-2 font-medium">
              <Checkbox
                className={CHECKBOX}
                checked={show[layer.name]}
                onCheckedChange={(value) => setShow((prev) => ({ ...prev, [layer.name]: value === true }))}
              />
              {layer.title}
            </label>
            {layer.ok &&
              (layer.empty ? (
                <p className="text-muted-foreground">{layer.empty}</p>
              ) : (
                <ul className="flex flex-wrap gap-x-4 gap-y-1">
                  {layer.items.map((item) => (
                    <li key={item.label} className="flex items-center gap-1.5">
                      <span className={cn("size-3 shrink-0", item.swatch)} aria-hidden="true" />
                      {item.label}
                    </li>
                  ))}
                </ul>
              ))}
          </div>
        ))}
      </div>

      {nothing ? null : (
        <div className="relative h-[360px] overflow-hidden rounded-[10px] border border-border sm:h-[440px]">
          <MapGL
            key={tiles.attempt}
            ref={mapRef}
            mapStyle={MAP_STYLE}
            initialViewState={{ longitude: 106.7, latitude: 10.78, zoom: 11 }}
            style={{ width: "100%", height: "100%" }}
            interactiveLayerIds={[REPORT_DOT, REPORT_SQUARE, FORECAST_FILL]}
            // The page scrolls past the map: zoom needs Ctrl, or two fingers on touch.
            cooperativeGestures
            onLoad={() => {
              hideBaseMapIcons(mapRef.current, "area-");
              setReady(true);
            }}
            onClick={onClick}
            onError={tiles.onError}
          >
            <NavigationControl position="top-left" showCompass={false} />
            <Source id="area-forecast" type="geojson" data={spotData}>
              <Layer
                id={FORECAST_FILL}
                type="fill"
                paint={{
                  "fill-color": ["match", ["get", "tier"], "high", HIGH, MEDIUM],
                  "fill-opacity": ["match", ["get", "tier"], "high", 0.45, 0.25],
                }}
              />
              <Layer
                id={FORECAST_LINE}
                type="line"
                paint={{
                  "line-color": ["case", ["!=", ["get", "label"], ""], "#18181b", ["match", ["get", "tier"], "high", HIGH, MEDIUM]],
                  "line-width": [
                    "case",
                    ["==", ["get", "key"], spotKey ?? ""],
                    4,
                    ["!=", ["get", "label"], ""],
                    2.5,
                    1,
                  ],
                }}
              />
            </Source>
            <Source id="area-report-squares" type="geojson" data={squareData}>
              <Layer id={REPORT_SQUARE} type="line" minzoom={15} paint={{ "line-color": REPORT, "line-width": 2 }} />
            </Source>
            <Source id="area-report-dots" type="geojson" data={dotData}>
              <Layer
                id={REPORT_DOT}
                type="circle"
                paint={{ "circle-color": REPORT, "circle-radius": 10, "circle-stroke-width": 2, "circle-stroke-color": "#ffffff" }}
              />
              <Layer
                id={REPORT_COUNT}
                type="symbol"
                layout={{ "text-field": ["get", "count"], "text-font": TEXT_FONT, "text-size": 11, "text-allow-overlap": true }}
                paint={{ "text-color": "#ffffff" }}
              />
            </Source>
            {/* Last, so the check result is drawn above the report circles. */}
            <Source id="area-forecast-labels" type="geojson" data={spotData}>
              <Layer
                id={FORECAST_TEXT}
                type="symbol"
                minzoom={13}
                layout={{ "text-field": ["get", "label"], "text-font": TEXT_FONT, "text-size": 11, "text-offset": [0, 1.4] }}
                paint={{ "text-color": "#18181b", "text-halo-color": "#ffffff", "text-halo-width": 1.5 }}
              />
            </Source>
          </MapGL>

          {loading && (
            <div className="absolute inset-0" aria-busy="true">
              <Skeleton className="size-full bg-muted" />
              <span className="sr-only">{t("Loading...")}</span>
            </div>
          )}

          {spot && (
            <aside
              aria-live="polite"
              className="absolute bottom-8 left-3 right-3 space-y-1 rounded-[10px] border border-border bg-card p-3 text-sm shadow-lg sm:left-auto sm:w-64"
            >
              <p className="font-semibold">{t("Forecast spot")}</p>
              <p>
                {t("Forecast level")}: {t(AREA_RISK_LABELS[spot.tier])}
              </p>
              <p>
                {t("On-site check")}: {t(AREA_SPOT_STATUS_LABELS[spot.status])}
              </p>
              <button
                type="button"
                className="min-h-6 cursor-pointer font-medium underline underline-offset-4"
                onClick={() => setSpotKey(null)}
              >
                {t("Close")}
              </button>
            </aside>
          )}
        </div>
      )}
      <GridCellDetailDialog areaId={Number(areaId)} />
    </section>
  );
}
