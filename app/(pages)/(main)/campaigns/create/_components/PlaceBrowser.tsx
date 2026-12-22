import { useId, useState, type ReactNode } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import dynamic from '@/libs/dynamic';

import type { PlaceCardState } from './PlaceCard';
import type { Center, Place } from './PlaceMap';

const PlaceMap = dynamic(() => import('./PlaceMap'), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

/** Numbered cards next to a map with the same numbers; clicking a card or a marker brings it forward. */
export function PlaceBrowser({
  places,
  center,
  footer,
  renderCard,
}: {
  places: Place[];
  center: Center | null;
  footer?: ReactNode;
  renderCard: (index: number, state: PlaceCardState) => ReactNode;
}) {
  const listId = useId();
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const cardId = (key: string) => `${listId}-${key}`;
  const selectFromMap = (key: string) => {
    setSelectedKey(key);
    document.getElementById(cardId(key))?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:h-[460px] md:grid-cols-2">
      <div className="h-[260px] overflow-hidden rounded-[10px] border border-[rgba(136,122,71,0.5)] md:order-last md:h-full">
        <PlaceMap
          places={places}
          center={center}
          hoveredKey={hoveredKey}
          selectedKey={selectedKey}
          onSelect={selectFromMap}
        />
      </div>
      <div className="min-h-0 md:overflow-y-auto md:p-2">
        <ul className="flex flex-col gap-3">
          {places.map((place, i) =>
            renderCard(i, {
              id: cardId(place.key),
              number: i + 1,
              picked: place.picked,
              hovered: place.key === hoveredKey,
              selected: place.key === selectedKey,
              onHover: (hovered) => setHoveredKey(hovered ? place.key : null),
              onSelect: () => setSelectedKey(place.key),
            }),
          )}
        </ul>
        {footer}
      </div>
    </div>
  );
}
