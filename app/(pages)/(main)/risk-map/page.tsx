import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import MapGL, {
  Layer,
  Marker,
  NavigationControl,
  Source,
  type MapLayerMouseEvent,
  type MapRef,
  type StyleSpecification,
} from "react-map-gl/maplibre";
import type { FeatureCollection, Point, Polygon } from "geojson";
import type { GeoJSONSource } from "maplibre-gl";
import { TbCurrentLocation } from "react-icons/tb";
import "maplibre-gl/dist/maplibre-gl.css";

import { useGetNearRiskCells } from "@/apis/risk-site/getNearRiskCells";
import { useGetRiskCells } from "@/apis/risk-site/getRiskCells";
import type { IRiskCell } from "@/apis/risk-site/models/riskSite";
import { Button } from "@/components/client/shared/Button";
import { sectionCardClass } from "@/components/client/shared/CollapsibleCard";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { haversineMeters, hasGeolocation } from "@/libs/geo";
import type { LatLng } from "@/libs/geocoding";
import { GOONG_STYLE_URL } from "@/libs/goong";
import { cn } from "@/libs/utils";
import { RiskPromptCard } from "@/modules/RiskPromptCard";
import useAuthStore from "@/stores/useAuthStore";

/** Without a Goong key (local dev) fall back to plain OpenStreetMap tiles. */
const OSM_STYLE: StyleSpecification = {
  version: 8,
  glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};

const HCM_CENTER: LatLng = { lat: 10.7769, lng: 106.7009 };
const M_PER_DEG_LAT = 111_320;

// Font names must exist in the style's glyph server.
const TEXT_FONT = GOONG_STYLE_URL ? ["Roboto Regular"] : ["Open Sans Regular"];

/** Below this zoom nearby cells merge into numbered bubbles; from it they are true squares. */
const SQUARE_MIN_ZOOM = 13;

const SOURCE_POINTS = "risk-cell-points";
const LAYER_CLUSTERS = "risk-cell-clusters";
const LAYER_POINTS = "risk-cell-point";
const LAYER_CELLS = "risk-cell-fill";

// Map paint cannot read CSS variables: these repeat the app's warning tone, --foreground-tertiary,
// --button-accent and --background-primary.
const COLOR_HIGH = "#c2410c";
const COLOR_ANSWERED = "#7e7e7e";
const COLOR_SELECTED = "#665814";
const COLOR_PAGE = "#f5f4eb";
// Answered by me: grey, so the map shows what is left to check.
const CELL_COLOR = ["case", ["==", ["get", "answered"], 1], COLOR_ANSWERED, COLOR_HIGH] as never;

function squareOf(c: IRiskCell, sizeM: number): [number, number][] {
  const dLat = sizeM / 2 / M_PER_DEG_LAT;
  const dLng = sizeM / 2 / (M_PER_DEG_LAT * Math.cos((c.latitude * Math.PI) / 180));
  const { longitude: x, latitude: y } = c;
  return [
    [x - dLng, y - dLat],
    [x + dLng, y - dLat],
    [x + dLng, y + dLat],
    [x - dLng, y + dLat],
    [x - dLng, y - dLat],
  ];
}

/**
 * Areas the dumpsite-risk model ranks highest (top 10 % of the active run), drawn from the API. The
 * score is relative and has no time dimension: the page says "high risk", never a percentage or a
 * forecast. "Near me" lists the cells to check around the user, which may include other cells too.
 */
export default function RiskMapPage() {
  const { t } = useTranslation();
  const mapRef = useRef<MapRef>(null);
  const isAuthenticated = useAuthStore((s) => s.is_authenticated);

  const { data, isLoading } = useGetRiskCells();
  const run = data?.data;
  const cells = useMemo(() => run?.items ?? [], [run]);
  const sizeM = run?.grid_size_m ?? 250;

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [position, setPosition] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());

  const { data: nearData, isFetching: nearLoading } = useGetNearRiskCells(
    position && isAuthenticated ? { lat: position.lat, lng: position.lng } : null,
  );
  const prompts = (nearData?.data?.items ?? []).filter((p) => !hidden.has(p.cell_key));

  const selected = cells.find((c) => c.cell_key === selectedKey) ?? null;

  const squares = useMemo<FeatureCollection<Polygon, { key: string; answered: number }>>(
    () => ({
      type: "FeatureCollection",
      features: cells.map((c) => ({
        type: "Feature",
        properties: { key: c.cell_key, answered: c.my_verdict ? 1 : 0 },
        geometry: { type: "Polygon", coordinates: [squareOf(c, sizeM)] },
      })),
    }),
    [cells, sizeM],
  );

  const points = useMemo<FeatureCollection<Point, { key: string; answered: number }>>(
    () => ({
      type: "FeatureCollection",
      features: cells.map((c) => ({
        type: "Feature",
        properties: { key: c.cell_key, answered: c.my_verdict ? 1 : 0 },
        geometry: { type: "Point", coordinates: [c.longitude, c.latitude] },
      })),
    }),
    [cells],
  );

  const hide = (cellKey: string) => {
    setHidden((s) => new Set(s).add(cellKey));
    if (cellKey === selectedKey) setSelectedKey(null);
  };

  const locate = () => {
    if (!hasGeolocation()) {
      setLocateError(t("Your browser cannot share your location"));
      return;
    }
    setLocating(true);
    setLocateError(null);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const pos = { lat: p.coords.latitude, lng: p.coords.longitude };
        setPosition(pos);
        setLocating(false);
        mapRef.current?.flyTo({ center: [pos.lng, pos.lat], zoom: 14, duration: 600 });
      },
      () => {
        setLocating(false);
        setLocateError(t("Could not get your location"));
      },
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  };

  const handleLoad = () => {
    const map = mapRef.current?.getMap();
    if (!map) return;
    // dragRotate={false} covers the mouse only: a tilted grid is hard to read and there is no compass.
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    // Hide the base map's shops and offices so the cells stand out; streets, wards and stations stay.
    for (const layer of map.getStyle().layers ?? []) {
      if (layer.id.startsWith("poi-scalerank")) map.setLayoutProperty(layer.id, "visibility", "none");
    }
    // A veil in the page colour, under the labels, mutes the base map's bright greens and blues.
    const firstLabel = map.getStyle().layers?.find((l) => l.type === "symbol" && !l.id.startsWith("risk-cell"));
    if (firstLabel) {
      map.addLayer(
        { id: "page-veil", type: "background", paint: { "background-color": COLOR_PAGE, "background-opacity": 0.5 } },
        firstLabel.id,
      );
    }
  };

  const handleClick = (e: MapLayerMouseEvent) => {
    const feature = e.features?.[0];
    // Bubble: zoom in far enough to break it apart.
    if (feature?.layer.id === LAYER_CLUSTERS) {
      const source = mapRef.current?.getSource(SOURCE_POINTS) as GeoJSONSource | undefined;
      const [lng, lat] = (feature.geometry as Point).coordinates;
      void source?.getClusterExpansionZoom(feature.properties?.cluster_id as number).then((zoom) => {
        mapRef.current?.easeTo({ center: [lng, lat], zoom: zoom + 0.5 });
      });
      return;
    }
    const key = feature?.properties?.key;
    setSelectedKey(typeof key === "string" ? key : null);
  };

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr]">
      <section className={cn(sectionCardClass, "flex flex-col gap-4 lg:col-start-2")}>
        <h2 className="sr-only">{t("Trash risk map")}</h2>
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <Button
              variant="brown"
              size="large"
              className="min-w-0 flex-1"
              iconLeft={<TbCurrentLocation className="size-4" aria-hidden />}
              onClick={locate}
              isLoading={locating}
            >
              {t("Find areas near me")}
            </Button>
          ) : (
            <p className="flex-1 text-sm">{t("Sign in to send your answer")}</p>
          )}
          <InfoTooltip
            iconClassName="size-5"
            content={t("These are the areas where trash is most likely to pile up. Help by checking the ones near you.")}
          />
        </div>
        {locateError ? (
          <p role="alert" className="text-sm text-red-600">
            {locateError}
          </p>
        ) : null}
        <ul className="flex flex-col gap-2.5 border-t border-[rgba(136,122,71,0.2)] pt-4 text-sm text-foreground-secondary">
          <li className="flex items-center gap-3">
            <span
              aria-hidden
              className="flex size-5 shrink-0 items-center justify-center rounded-full text-xs text-white"
              style={{ backgroundColor: COLOR_HIGH }}
            >
              5
            </span>
            {t("Number of areas close together")}
          </li>
          <li className="flex items-center gap-3">
            <span
              aria-hidden
              className="size-5 shrink-0 border"
              style={{ borderColor: COLOR_HIGH, backgroundColor: `${COLOR_HIGH}33` }}
            />
            {t("High-risk area, {{size}} m wide", { size: sizeM })}
          </li>
          <li className="flex items-center gap-3">
            <span
              aria-hidden
              className="size-5 shrink-0 border"
              style={{ borderColor: COLOR_ANSWERED, backgroundColor: `${COLOR_ANSWERED}33` }}
            />
            {t("Area you already answered")}
          </li>
        </ul>
      </section>

      <div className="relative h-[65dvh] min-h-[420px] overflow-hidden rounded-xl border border-[rgba(136,122,71,0.4)] shadow-sm lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:h-[calc(100dvh-6.5rem)]">
        <MapGL
          ref={mapRef}
          mapStyle={GOONG_STYLE_URL ?? OSM_STYLE}
          initialViewState={{ latitude: HCM_CENTER.lat, longitude: HCM_CENTER.lng, zoom: 11 }}
          style={{ width: "100%", height: "100%" }}
          interactiveLayerIds={[LAYER_CLUSTERS, LAYER_POINTS, LAYER_CELLS]}
          dragRotate={false}
          touchPitch={false}
          onLoad={handleLoad}
          onClick={handleClick}
        >
          <NavigationControl position="bottom-left" showCompass={false} />
          <Source
            id={SOURCE_POINTS}
            type="geojson"
            data={points}
            cluster
            clusterMaxZoom={SQUARE_MIN_ZOOM - 1}
            clusterRadius={60}
          >
            <Layer
              id={LAYER_CLUSTERS}
              type="circle"
              filter={["has", "point_count"]}
              paint={{
                "circle-color": COLOR_HIGH,
                "circle-opacity": 0.9,
                "circle-radius": ["step", ["get", "point_count"], 11, 10, 14, 30, 18],
                "circle-stroke-width": 2,
                "circle-stroke-color": "#ffffff",
              }}
            />
            <Layer
              id="risk-cell-cluster-count"
              type="symbol"
              filter={["has", "point_count"]}
              layout={{
                "text-field": ["get", "point_count"],
                "text-font": TEXT_FONT,
                "text-size": 12,
                "text-allow-overlap": true,
              }}
              paint={{ "text-color": "#ffffff" }}
            />
            <Layer
              id={LAYER_POINTS}
              type="circle"
              filter={["!", ["has", "point_count"]]}
              maxzoom={SQUARE_MIN_ZOOM}
              paint={{
                "circle-color": CELL_COLOR,
                "circle-radius": 6,
                "circle-stroke-width": ["case", ["==", ["get", "key"], selectedKey ?? ""], 3, 1.5],
                "circle-stroke-color": ["case", ["==", ["get", "key"], selectedKey ?? ""], COLOR_SELECTED, "#ffffff"],
              }}
            />
          </Source>
          <Source id="risk-cells" type="geojson" data={squares}>
            <Layer
              id={LAYER_CELLS}
              type="fill"
              minzoom={SQUARE_MIN_ZOOM}
              paint={{
                "fill-color": CELL_COLOR,
                "fill-opacity": ["case", ["==", ["get", "key"], selectedKey ?? ""], 0.4, 0.2],
              }}
            />
            <Layer
              id="risk-cell-line"
              type="line"
              minzoom={SQUARE_MIN_ZOOM}
              paint={{
                "line-color": ["case", ["==", ["get", "key"], selectedKey ?? ""], COLOR_SELECTED, CELL_COLOR],
                "line-width": ["case", ["==", ["get", "key"], selectedKey ?? ""], 3, 1],
              }}
            />
          </Source>
          {position && (
            <Marker latitude={position.lat} longitude={position.lng}>
              <span className="block h-4 w-4 rounded-full border-2 border-white bg-blue-600 shadow" />
            </Marker>
          )}
        </MapGL>

        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-background/60 text-sm">
            {t("Loading...")}
          </div>
        ) : null}
        {!isLoading && cells.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-foreground-secondary">
            {t("No high-risk areas to show")}
          </div>
        ) : null}

        {selected && run?.version ? (
          <div className="absolute inset-x-3 top-3 sm:left-auto sm:w-80">
            <RiskPromptCard
              key={selected.cell_key}
              cell={{ ...selected, version: run.version }}
              highRisk
              distanceM={position ? haversineMeters(position, { lat: selected.latitude, lng: selected.longitude }) : null}
              observer={position}
              onDone={hide}
            />
            {selected.my_verdict ? (
              <p className="mt-2 rounded-md bg-card px-3 py-2 text-xs text-foreground-secondary shadow">
                {selected.my_verdict === "yes" ? t("You said there is trash here") : t("You said there is no trash here")}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {isAuthenticated && position ? (
        <div className="flex flex-col gap-4 lg:col-start-2">
          {!nearLoading && prompts.length === 0 ? (
            <p className="text-sm text-foreground-secondary">{t("Nothing to check near you right now")}</p>
          ) : null}
          {prompts.map((p) => (
            <RiskPromptCard key={p.cell_key} cell={p} distanceM={p.distance_m} observer={position} onDone={hide} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
