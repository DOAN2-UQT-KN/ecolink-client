import { memo, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import MapGL, { Marker, NavigationControl, type MapRef } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';

import { GOONG_STYLE_URL } from '@/libs/goong';
import { cn } from '@/libs/utils';
import { MapUnavailable } from '@/modules/AddressMap';

/** Wider on the right, so no marker sits under the zoom buttons. */
const FIT_OPTIONS = { padding: { top: 40, bottom: 40, left: 40, right: 64 }, maxZoom: 15 };

export type Center = { latitude: number; longitude: number };

export type Place = {
  key: string;
  latitude: number | null;
  longitude: number | null;
  /** Solid marker: there is a waste point here. */
  filled: boolean;
  picked: boolean;
};

type PlaceMapProps = {
  places: Place[];
  /** Where the search was made from. */
  center: Center | null;
  hoveredKey: string | null;
  selectedKey: string | null;
  onSelect: (key: string) => void;
};

/** The listed places as numbered markers, matching the numbers of the cards. */
const PlaceMap = memo(function PlaceMap({
  places,
  center,
  hoveredKey,
  selectedKey,
  onSelect,
}: PlaceMapProps) {
  const { t } = useTranslation();
  const mapRef = useRef<MapRef>(null);
  const loadedRef = useRef(false);
  const [failed, setFailed] = useState(false);

  const located = [...(center ? [center] : []), ...places].filter(
    (p): p is Center => p.latitude != null && p.longitude != null,
  );
  const lngs = located.map((p) => p.longitude);
  const lats = located.map((p) => p.latitude);
  const west = Math.min(...lngs);
  const south = Math.min(...lats);
  const east = Math.max(...lngs);
  const north = Math.max(...lats);
  const hasBounds = located.length > 0;

  useEffect(() => {
    if (!hasBounds) return;
    mapRef.current?.fitBounds([west, south, east, north], { ...FIT_OPTIONS, duration: 600 });
  }, [hasBounds, west, south, east, north]);

  if (!GOONG_STYLE_URL || failed || !hasBounds) return <MapUnavailable />;

  return (
    <MapGL
      ref={mapRef}
      mapStyle={GOONG_STYLE_URL}
      initialViewState={{ bounds: [west, south, east, north], fitBoundsOptions: FIT_OPTIONS }}
      style={{ width: '100%', height: '100%' }}
      // The map sits inside a long form: the wheel must keep scrolling the page.
      scrollZoom={false}
      dragRotate={false}
      onLoad={() => {
        loadedRef.current = true;
      }}
      onError={() => {
        if (!loadedRef.current) setFailed(true);
      }}
    >
      <NavigationControl showCompass={false} />
      {center && (
        <Marker latitude={center.latitude} longitude={center.longitude}>
          <span
            role="img"
            aria-label={t('Search centre')}
            title={t('Search centre')}
            className="block size-4 rounded-full border-2 border-white bg-blue-600 shadow"
          />
        </Marker>
      )}
      {places.map((place, i) => {
        if (place.latitude == null || place.longitude == null) return null;
        const selected = place.key === selectedKey;
        const highlighted = selected || place.picked || place.key === hoveredKey;
        return (
          <Marker
            key={place.key}
            latitude={place.latitude}
            longitude={place.longitude}
            style={{ zIndex: selected ? 3 : highlighted ? 2 : 1 }}
          >
            <button
              type="button"
              aria-label={t('Place {{n}}', { n: i + 1 })}
              aria-pressed={selected}
              onClick={() => onSelect(place.key)}
              className={cn(
                'flex size-8 cursor-pointer items-center justify-center rounded-full border-2 text-xs font-semibold shadow-md transition-transform',
                place.filled
                  ? 'border-white bg-button-accent text-white'
                  : 'border-button-accent bg-white text-button-accent',
                highlighted && 'scale-125 ring-2 ring-button-accent/50',
                selected && 'scale-150 shadow-xl',
              )}
            >
              {i + 1}
            </button>
          </Marker>
        );
      })}
    </MapGL>
  );
});

export default PlaceMap;
