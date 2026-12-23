import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { MapRef, StyleSpecification } from "react-map-gl/maplibre";

import { Button } from "@/components/ui/button";
import { GOONG_STYLE_URL } from "@/libs/goong";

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

export const MAP_STYLE = GOONG_STYLE_URL ?? OSM_STYLE;

// Font names must exist in the style's glyph server.
export const TEXT_FONT = GOONG_STYLE_URL ? ["Roboto Regular"] : ["Open Sans Regular"];

const M_PER_DEG_LAT = 111_320;

/** Closed ring of a square of `size` metres around a centre. */
export function squareOf(lat: number, lng: number, size: number): [number, number][] {
  const half = size / 2;
  const dLat = half / M_PER_DEG_LAT;
  const dLng = half / (M_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180));
  return [
    [lng - dLng, lat - dLat],
    [lng + dLng, lat - dLat],
    [lng + dLng, lat + dLat],
    [lng - dLng, lat + dLat],
    [lng - dLng, lat - dLat],
  ];
}

/** Hides the base map's own icons (shops, banks...) so only our layers stand out; street names stay. */
export function hideBaseMapIcons(ref: MapRef | null, ownPrefix: string) {
  const map = ref?.getMap();
  for (const layer of map?.getStyle().layers ?? []) {
    if (layer.type !== "symbol" || layer.id.startsWith(ownPrefix)) continue;
    if (map?.getLayoutProperty(layer.id, "icon-image") !== undefined) {
      map.setLayoutProperty(layer.id, "visibility", "none");
    }
  }
}

/** Remounting the map (`attempt` as its key) is the only way to ask for failed tiles again. */
export function useMapFailure() {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  return {
    failed,
    attempt,
    onError: () => setFailed(true),
    retry: () => {
      setFailed(false);
      setAttempt((value) => value + 1);
    },
  };
}

/** A refusal (403) says so and offers no retry: asking again gives the same answer. */
export function LoadError({ message, status, onRetry }: { message: string; status?: number; onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-card p-3">
      <p className="text-sm font-medium">{status === 403 ? t("You do not have access to this data") : message}</p>
      {status !== 403 && (
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          {t("Retry")}
        </Button>
      )}
    </div>
  );
}
