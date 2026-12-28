import type { StyleSpecification } from "maplibre-gl";

// Only place that reads Goong env (constitution XXV). Keys are browser-side; restrict them by domain in the Goong console.
const MAPTILES_KEY = import.meta.env.VITE_GOONG_MAPTILES_KEY?.trim();

export const GOONG_API_KEY = import.meta.env.VITE_GOONG_API_KEY?.trim() || undefined;

export const GOONG_REST_BASE = "https://rsapi.goong.io";

export const GOONG_STYLE_URL: string | null = MAPTILES_KEY
  ? `https://tiles.goong.io/assets/goong_map_web.json?api_key=${MAPTILES_KEY}`
  : null;

export const isGoongMapConfigured = GOONG_STYLE_URL !== null;

/**
 * Only the area around Ho Chi Minh City, where the app works. Zoomed out, OpenStreetMap labels the
 * Hoang Sa and Truong Sa islands with Chinese names, which must not appear here.
 */
const OSM_STYLE: StyleSpecification = {
  version: 8,
  glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      bounds: [105.9, 9.9, 108.1, 12],
      minzoom: 8,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};

/** Style for every map: Goong when its key is set, else plain OpenStreetMap tiles. */
export const MAP_STYLE: string | StyleSpecification = GOONG_STYLE_URL ?? OSM_STYLE;
