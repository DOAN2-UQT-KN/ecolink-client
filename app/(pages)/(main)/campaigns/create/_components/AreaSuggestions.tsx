import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWatch } from 'react-hook-form';

import { useGetAreaSuggestions } from '@/apis/campaign/getAreaSuggestions';
import type {
  IAreaSuggestion,
  RiskLevel,
  SuggestedAction,
} from '@/apis/campaign/models/areaSuggestion';
import { useRequestRiskVerification } from '@/apis/risk-site/requestRiskVerification';
import { Button } from '@/components/client/shared/Button';
import { InfoTooltip } from '@/components/ui/InfoTooltip';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { useCampaign } from '../_context/CampaignContext';

const RADIUS_OPTIONS_KM = [2, 5, 10] as const;
/** Radius that covers a whole 250 m area around the centroid of its waste points. */
const AREA_COVER_RADIUS_KM = 0.4;
/** Areas without waste points shown before "Show more", so they do not bury the ones to clean. */
const EMPTY_AREAS_SHOWN = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

const RISK_LABEL: Record<RiskLevel, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

const RISK_CLASS: Record<RiskLevel, string> = {
  high: 'text-destructive font-semibold',
  medium: 'text-amber-700 font-medium',
  low: 'text-foreground-tertiary',
};

const ACTION_LABEL: Record<SuggestedAction, string> = {
  PRIORITIZE_CAMPAIGN: 'Prioritize a campaign',
  HANDLE_EXISTING: 'Handle existing points',
  MONITOR_RECONTAMINATION: 'Watch for re-contamination',
  INVITE_VERIFICATION: 'Invite the community to verify',
  KEEP_MONITORING: 'Keep monitoring',
};

type Center = { latitude: number; longitude: number };

/**
 * "Gợi ý khu vực" (UC02) for one meeting point: areas near it ranked from free waste points and
 * the forecast. Picking an area moves the meeting point there; its waste points are then picked
 * in the list as usual. The forecast never creates a waste point.
 */
const AreaSuggestions = memo(function AreaSuggestions({ index }: { index: number }) {
  const { t, i18n } = useTranslation();
  const { form, organization, campaign } = useCampaign();
  const point = useWatch({ control: form.control, name: `meeting_points.${index}` });
  const organizationId =
    useWatch({ control: form.control, name: 'organization_id' }) || organization?.id;

  const [open, setOpen] = useState(false);
  const [center, setCenter] = useState<Center | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(5);
  const [showAll, setShowAll] = useState(false);
  const [requested, setRequested] = useState<Set<string>>(new Set());

  const pointCenter: Center | null =
    point?.latitude != null && point?.longitude != null
      ? { latitude: point.latitude, longitude: point.longitude }
      : null;

  const { data, isLoading } = useGetAreaSuggestions(
    open && center && organizationId
      ? {
          organizationId,
          latitude: center.latitude,
          longitude: center.longitude,
          radiusKm,
          ...(campaign?.id ? { campaignId: campaign.id } : {}),
        }
      : null,
    { staleTime: 60_000 },
  );
  const areas = data?.data?.areas ?? [];
  // The API sorts areas with waste points first, then the rest by forecast and distance.
  const collapsedCount =
    areas.filter((a) => a.free_report_count > 0).length + EMPTY_AREAS_SHOWN;
  const visibleAreas = showAll ? areas : areas.slice(0, collapsedCount);

  const { mutate: requestVerification, isPending: isRequesting } = useRequestRiskVerification();

  const toggle = () => {
    // The search stays around the point as it was when opened, so the list does not reshuffle
    // when picking an area moves the point.
    if (!open && !center) setCenter(pointCenter);
    setOpen(!open);
  };

  const pickArea = (area: IAreaSuggestion) => {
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
        onSuccess: () => setRequested((prev) => new Set(prev).add(area.cell_key)),
      },
    );
  };

  const formatDate = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString(i18n.language) : '—';
  const waitedDays = (iso: string | null) =>
    iso ? Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / DAY_MS)) : null;

  return (
    <div className="flex flex-col gap-3 rounded-[10px] border border-dashed border-[rgba(136,122,71,0.5)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-display-4 font-semibold !text-button-accent">
            {t('Area suggestions')}
          </span>
          <InfoTooltip
            content={t(
              'Areas ranked by free waste points, severity, waiting time and distance; the forecast only adds priority and never creates waste points.',
            )}
          />
        </div>
        <Button
          type="button"
          variant="outlined-brown"
          size="small"
          isDisabled={!pointCenter && !open}
          onClick={toggle}
        >
          {open ? t('Hide') : t('Show suggestions')}
        </Button>
      </div>

      {!pointCenter && !open && (
        <span className="text-xs text-foreground-tertiary">
          {t('Pick the meeting point location first to see suggested areas nearby')}
        </span>
      )}

      {open && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-foreground-tertiary">{t('Within')}</span>
            {RADIUS_OPTIONS_KM.map((km) => (
              <Button
                key={km}
                type="button"
                size="small"
                variant={km === radiusKm ? 'brown' : 'outlined-brown'}
                onClick={() => setRadiusKm(km)}
              >
                {t('{{km}} km', { km })}
              </Button>
            ))}
            <Button
              type="button"
              size="small"
              variant="outlined-brown"
              isDisabled={!pointCenter}
              onClick={() => setCenter(pointCenter)}
            >
              {t('Search around current location')}
            </Button>
          </div>

          {isLoading ? (
            <Skeleton className="h-[160px] w-full rounded-[10px]" />
          ) : areas.length === 0 ? (
            <span className="text-sm text-foreground-tertiary">
              {t('No suggested areas nearby')}
            </span>
          ) : (
            <div className="max-h-[50vh] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('Area')}</TableHead>
                    <TableHead>{t('Free waste points')}</TableHead>
                    <TableHead>{t('Severity')}</TableHead>
                    <TableHead>{t('Waiting')}</TableHead>
                    <TableHead>{t('Forecast risk')}</TableHead>
                    <TableHead>{t('Last cleaned')}</TableHead>
                    <TableHead>{t('Suggestion')}</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleAreas.map((area) => {
                    const waited = waitedDays(area.waiting_since);
                    const picked = point?.suggested_cell_key === area.cell_key;
                    return (
                      <TableRow key={area.cell_key} data-state={picked ? 'selected' : undefined}>
                        <TableCell>{t('{{km}} km away', { km: area.distance_km })}</TableCell>
                        <TableCell>{area.free_report_count}</TableCell>
                        <TableCell>{area.max_severity ?? '—'}</TableCell>
                        <TableCell>
                          {waited == null ? '—' : t('{{count}} days', { count: waited })}
                        </TableCell>
                        <TableCell
                          className={area.risk_level ? RISK_CLASS[area.risk_level] : undefined}
                        >
                          {area.risk_level ? t(RISK_LABEL[area.risk_level]) : t('No forecast')}
                        </TableCell>
                        <TableCell>{formatDate(area.last_cleaned_at)}</TableCell>
                        <TableCell className="font-medium">
                          {t(ACTION_LABEL[area.suggested_action])}
                        </TableCell>
                        <TableCell className="text-right">
                          {area.free_report_count > 0 ? (
                            <Button
                              type="button"
                              size="small"
                              variant={picked ? 'brown' : 'outlined-brown'}
                              onClick={() => pickArea(area)}
                            >
                              {picked ? t('Chosen') : t('Choose area')}
                            </Button>
                          ) : area.suggested_action === 'INVITE_VERIFICATION' ? (
                            requested.has(area.cell_key) ? (
                              <span className="text-xs font-medium text-foreground-tertiary">
                                {t('Verification requested')}
                              </span>
                            ) : (
                              <Button
                                type="button"
                                size="small"
                                variant="outlined-green"
                                isDisabled={isRequesting}
                                onClick={() => askVerification(area)}
                              >
                                {t('Request verification')}
                              </Button>
                            )
                          ) : null}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {areas.length > collapsedCount && (
                <Button
                  type="button"
                  size="small"
                  variant="outlined-brown"
                  className="mt-2"
                  onClick={() => setShowAll(!showAll)}
                >
                  {showAll ? t('Show less') : t('Show more')}
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
});

export default AreaSuggestions;
