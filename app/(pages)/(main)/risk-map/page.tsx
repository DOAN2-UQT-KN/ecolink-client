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
import type { FeatureCollection, Polygon } from "geojson";
import "maplibre-gl/dist/maplibre-gl.css";

import { useGetNearRiskCells } from "@/apis/risk-site/getNearRiskCells";
import { useGetRiskCells } from "@/apis/risk-site/getRiskCells";
import type { IRiskCell } from "@/apis/risk-site/models/riskSite";
import { Button } from "@/components/client/shared/Button";
import { haversineMeters, hasGeolocation } from "@/libs/geo";
import type { LatLng } from "@/libs/geocoding";
import { GOONG_STYLE_URL } from "@/libs/goong";
import { RiskPromptCard, isRiskPromptSnoozed } from "@/modules/RiskPromptCard";
import useAuthStore from "@/stores/useAuthStore";

/** Without a Goong key (local dev) fall back to plain OpenStreetMap tiles. */
const OSM_STYLE: StyleSpecification = {
  version: 8,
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
const LAYER_CELLS = "risk-cell-fill";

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
  const prompts = (nearData?.data?.items ?? []).filter(
    (p) => !hidden.has(p.cell_key) && !isRiskPromptSnoozed(p.cell_key),
  );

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

  const handleClick = (e: MapLayerMouseEvent) => {
    const key = e.features?.[0]?.properties?.key;
    setSelectedKey(typeof key === "string" ? key : null);
  };

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-4 px-4 pb-6 pt-28 lg:grid-cols-[1fr_360px]">
      <div className="relative h-[78vh] min-h-[480px] overflow-hidden rounded-[10px] border border-border">
        <MapGL
          ref={mapRef}
          mapStyle={GOONG_STYLE_URL ?? OSM_STYLE}
          initialViewState={{ latitude: HCM_CENTER.lat, longitude: HCM_CENTER.lng, zoom: 11 }}
          style={{ width: "100%", height: "100%" }}
          interactiveLayerIds={[LAYER_CELLS]}
          onClick={handleClick}
        >
          <NavigationControl position="top-left" showCompass={false} />
          <Source id="risk-cells" type="geojson" data={squares}>
            <Layer
              id={LAYER_CELLS}
              type="fill"
              paint={{
                // Answered by me: grey, so the map shows what is left to check.
                "fill-color": ["case", ["==", ["get", "answered"], 1], "#9ca3af", "#dc2626"],
                "fill-opacity": 0.45,
              }}
            />
            <Layer
              id="risk-cell-line"
              type="line"
              paint={{
                "line-color": ["case", ["==", ["get", "key"], selectedKey ?? ""], "#2563eb", "#7f1d1d"],
                "line-width": ["case", ["==", ["get", "key"], selectedKey ?? ""], 3, 0.5],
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
          <div className="absolute right-3 top-3 w-80">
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

      <aside className="flex flex-col gap-3">
        <div>
          <h1 className="text-lg font-semibold">{t("Trash risk map")}</h1>
          <p className="text-sm text-foreground-secondary">
            {t("Red squares are the areas where trash is most likely to pile up. Help by checking the ones near you.")}
          </p>
        </div>
        {!isAuthenticated ? (
          <p className="text-sm">{t("Sign in to send your answer")}</p>
        ) : (
          <>
            <Button variant="green" size="medium" onClick={locate} isLoading={locating}>
              {t("Find areas near me")}
            </Button>
            {locateError ? <p className="text-sm text-red-600">{locateError}</p> : null}
            {position && !nearLoading && prompts.length === 0 ? (
              <p className="text-sm text-foreground-secondary">{t("Nothing to check near you right now")}</p>
            ) : null}
            {position &&
              prompts.map((p) => (
                <RiskPromptCard key={p.cell_key} cell={p} distanceM={p.distance_m} observer={position} onDone={hide} />
              ))}
          </>
        )}
      </aside>
    </div>
  );
}
