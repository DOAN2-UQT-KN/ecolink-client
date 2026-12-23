import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { TbMapSearch, TbPhotoOff } from 'react-icons/tb';

import type {
  IAreaSuggestion,
  RiskLevel,
  SuggestedAction,
} from '@/apis/campaign/models/areaSuggestion';
import { useGetReportDetail } from '@/apis/incident/getReportDetail';
import { Button } from '@/components/client/shared/Button';
import { Pill, type PillTone } from '@/components/ui/Pill';
import { getSeverityLevel } from '@/constants/severity';
import { formatDistance, useCellAddress } from '@/modules/RiskPromptCard';

import { PlaceCard, type PlaceCardState } from './PlaceCard';

const DAY_MS = 24 * 60 * 60 * 1000;

const RISK_PILL: Record<RiskLevel, { label: string; tone: PillTone }> = {
  high: { label: 'High-risk area', tone: 'red' },
  medium: { label: 'Medium risk area', tone: 'amber' },
  low: { label: 'Low risk area', tone: 'neutral' },
};

/** Why the area is listed, in plain words. */
const REASON: Record<SuggestedAction, string> = {
  PRIORITIZE_CAMPAIGN: 'Clean this area first, trash easily piles up here',
  HANDLE_EXISTING: 'Reported trash here is waiting for a campaign',
  MONITOR_RECONTAMINATION: 'Cleaned recently, but trash may come back',
  INVITE_VERIFICATION: 'No reports yet, but there may be trash here',
  KEEP_MONITORING: 'Nothing to clean here right now',
};

type AreaSuggestionCardProps = {
  area: IAreaSuggestion;
  state: PlaceCardState;
  requested: boolean;
  isRequesting: boolean;
  onPick: (area: IAreaSuggestion) => void;
  onRequest: (area: IAreaSuggestion) => void;
};

/** One suggested area, shown as a place: photo and address of its most severe waste point. */
const AreaSuggestionCard = memo(function AreaSuggestionCard({
  area,
  state,
  requested,
  isRequesting,
  onPick,
  onRequest,
}: AreaSuggestionCardProps) {
  const { t, i18n } = useTranslation();
  const hasReports = area.free_report_count > 0;
  // The API sorts report ids by severity, worst first.
  const reportId = area.report_ids[0] ?? '';
  const { data, isLoading: isReportLoading } = useGetReportDetail(reportId, {
    enabled: Boolean(reportId),
    staleTime: 60_000,
  });
  const report = data?.data?.report;
  const photo = report?.image_urls?.[0] ?? report?.media_files?.[0]?.url;

  const needsGeocode = !isReportLoading && !report?.detail_address;
  const geocoded = useCellAddress(
    needsGeocode ? { latitude: area.center_lat, longitude: area.center_lng } : null,
  );
  const address = report?.detail_address || geocoded;

  const distance = t('{{distance}} away', { distance: formatDistance(area.distance_km * 1000) });
  const waitedDays = area.waiting_since
    ? Math.max(0, Math.floor((Date.now() - new Date(area.waiting_since).getTime()) / DAY_MS))
    : null;
  const facts = [
    address && distance,
    hasReports && t('{{count}} waste points', { count: area.free_report_count }),
    waitedDays != null &&
      (waitedDays === 0 ? t('new today') : t('waiting for {{count}} days', { count: waitedDays })),
    area.last_cleaned_at &&
      t('Cleaned on {{date}}', {
        date: new Date(area.last_cleaned_at).toLocaleDateString(i18n.language),
      }),
  ];

  const severity = getSeverityLevel(area.max_severity);
  const severityTone: PillTone = (area.max_severity ?? 0) >= 4 ? 'red' : 'amber';
  const risk = area.risk_level ? RISK_PILL[area.risk_level] : null;

  return (
    <PlaceCard
      {...state}
      photo={photo}
      isPhotoLoading={isReportLoading}
      placeholder={hasReports ? <TbPhotoOff size={28} /> : <TbMapSearch size={28} />}
      title={address ?? distance}
      facts={facts}
      description={t(REASON[area.suggested_action])}
      pills={
        <>
          {area.in_operating_area && (
            // Long in Vietnamese: wraps inside the narrow phone card instead of overflowing it.
            <Pill tone="green" className="max-w-full whitespace-normal">
              {t('In your operating area')}
            </Pill>
          )}
          {severity && (
            <Pill tone={severityTone}>{t('{{level}} severity', { level: t(severity.label) })}</Pill>
          )}
          {risk && <Pill tone={risk.tone}>{t(risk.label)}</Pill>}
        </>
      }
      action={
        hasReports ? (
          <Button
            type="button"
            size="small"
            variant={state.picked ? 'brown' : 'outlined-brown'}
            className="mt-1 w-fit !text-xs"
            onClick={() => onPick(area)}
          >
            {state.picked ? t('Chosen') : t('Choose area')}
          </Button>
        ) : area.suggested_action !== 'INVITE_VERIFICATION' ? null : requested ? (
          <span role="status" className="mt-1 text-xs font-medium text-foreground-secondary">
            {t('Verification requested')}
          </span>
        ) : (
          <Button
            type="button"
            size="small"
            variant="outlined-green"
            className="mt-1 w-fit !text-xs"
            isDisabled={isRequesting}
            onClick={() => onRequest(area)}
          >
            {t('Request verification')}
          </Button>
        )
      }
    />
  );
});

export default AreaSuggestionCard;
