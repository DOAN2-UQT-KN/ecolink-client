import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWatch } from 'react-hook-form';

import { useGetAreaSuggestions } from '@/apis/campaign/getAreaSuggestions';
import type { IAreaSuggestion } from '@/apis/campaign/models/areaSuggestion';
import { useRequestRiskVerification } from '@/apis/risk-site/requestRiskVerification';
import { Button } from '@/components/client/shared/Button';
import { Skeleton } from '@/components/ui/skeleton';

import { useCampaign } from '../_context/CampaignContext';
import AreaSuggestionCard from './AreaSuggestionCard';
import { PlaceBrowser } from './PlaceBrowser';
import type { Center } from './PlaceMap';

const RADIUS_OPTIONS_KM = [2, 5, 10] as const;
/** Radius that covers a whole 250 m area around the centroid of its waste points. */
const AREA_COVER_RADIUS_KM = 0.4;
/** Areas without waste points shown before "Show more", so they do not bury the ones to clean. */
const EMPTY_AREAS_SHOWN = 3;

/** Kept by the parent: this tab unmounts when another tab opens or the panel folds. */
export type AreaSearch = {
  /** Fixed once an area is picked, so the list does not reshuffle; null follows the meeting point. */
  center: Center | null;
  radiusKm: number;
  /** Areas the community was asked to verify. */
  requested: Set<string>;
};

export const INITIAL_AREA_SEARCH: AreaSearch = { center: null, radiusKm: 5, requested: new Set() };

/**
 * "Gợi ý khu vực" (UC02) for one meeting point: areas near it ranked from free waste points and
 * the forecast. Picking an area moves the meeting point there; its waste points are then picked
 * in the other tabs. The forecast never creates a waste point.
 */
const AreaSuggestions = memo(function AreaSuggestions({
  index,
  search,
  onSearchChange,
}: {
  index: number;
  search: AreaSearch;
  onSearchChange: (update: (prev: AreaSearch) => AreaSearch) => void;
}) {
  const { t } = useTranslation();
  const { form, organization, campaign } = useCampaign();
  const point = useWatch({ control: form.control, name: `meeting_points.${index}` });
  const organizationId =
    useWatch({ control: form.control, name: 'organization_id' }) || organization?.id;
  const [showAll, setShowAll] = useState(false);

  const pointCenter: Center | null =
    point?.latitude != null && point?.longitude != null
      ? { latitude: point.latitude, longitude: point.longitude }
      : null;
  const center = search.center ?? pointCenter;

  const { data, isLoading } = useGetAreaSuggestions(
    center && organizationId
      ? {
          organizationId,
          latitude: center.latitude,
          longitude: center.longitude,
          radiusKm: search.radiusKm,
          ...(campaign?.id ? { campaignId: campaign.id } : {}),
        }
      : null,
    { staleTime: 60_000 },
  );
  const areas = data?.data?.areas ?? [];
  // The API sorts areas with waste points first, then the rest by forecast, own operating area and distance.
  const collapsedCount =
    areas.filter((a) => a.free_report_count > 0).length + EMPTY_AREAS_SHOWN;
  const visibleAreas = showAll ? areas : areas.slice(0, collapsedCount);

  const { mutate: requestVerification, isPending: isRequesting } = useRequestRiskVerification();

  const pickArea = (area: IAreaSuggestion) => {
    onSearchChange((prev) => ({ ...prev, center }));
    const opts = { shouldDirty: true, shouldValidate: true };
    form.setValue(`meeting_points.${index}.latitude`, area.center_lat, opts);
    form.setValue(`meeting_points.${index}.longitude`, area.center_lng, opts);
    const radius = Number(point?.radius_km) || 0;
    if (radius < AREA_COVER_RADIUS_KM) {
      form.setValue(`meeting_points.${index}.radius_km`, AREA_COVER_RADIUS_KM, opts);
    }
    form.setValue(`meeting_points.${index}.suggested_cell_key`, area.cell_key, { shouldDirty: true });
  };

  const askVerification = (area: IAreaSuggestion) => {
    if (!organizationId) return;
    requestVerification(
      { cell_key: area.cell_key, organization_id: organizationId },
      {
        onSuccess: () =>
          onSearchChange((prev) => ({
            ...prev,
            requested: new Set(prev.requested).add(area.cell_key),
          })),
      },
    );
  };

  if (!center) {
    return (
      <span className="text-sm text-foreground-tertiary">
        {t('Pick the meeting point location first to see suggested areas nearby')}
      </span>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-foreground-tertiary">{t('Within')}</span>
        {RADIUS_OPTIONS_KM.map((km) => (
          <Button
            key={km}
            type="button"
            size="small"
            variant={km === search.radiusKm ? 'brown' : 'outlined-brown'}
            onClick={() => onSearchChange((prev) => ({ ...prev, radiusKm: km }))}
          >
            {t('{{km}} km', { km })}
          </Button>
        ))}
        {search.center && (
          <Button
            type="button"
            size="small"
            variant="outlined-brown"
            onClick={() => onSearchChange((prev) => ({ ...prev, center: null }))}
          >
            {t('Search around this meeting point')}
          </Button>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-[460px] w-full rounded-[10px]" />
      ) : areas.length === 0 ? (
        <span className="text-sm text-foreground-tertiary">{t('No suggested areas nearby')}</span>
      ) : (
        <PlaceBrowser
          center={center}
          places={visibleAreas.map((area) => ({
            key: area.cell_key,
            latitude: area.center_lat,
            longitude: area.center_lng,
            filled: area.free_report_count > 0,
            picked: point?.suggested_cell_key === area.cell_key,
          }))}
          renderCard={(i, state) => (
            <AreaSuggestionCard
              key={visibleAreas[i].cell_key}
              area={visibleAreas[i]}
              state={state}
              requested={search.requested.has(visibleAreas[i].cell_key)}
              isRequesting={isRequesting}
              onPick={pickArea}
              onRequest={askVerification}
            />
          )}
          footer={
            areas.length > collapsedCount && (
              <Button
                type="button"
                size="small"
                variant="outlined-brown"
                className="mt-3"
                onClick={() => setShowAll(!showAll)}
              >
                {showAll ? t('Show less') : t('Show more')}
              </Button>
            )
          }
        />
      )}
    </div>
  );
});

export default AreaSuggestions;
