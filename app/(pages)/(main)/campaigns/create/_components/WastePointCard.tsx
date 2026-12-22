import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { TbExternalLink, TbPhotoOff } from 'react-icons/tb';

import type { IIncident } from '@/apis/incident/models/incident';
import { Button } from '@/components/client/shared/Button';
import { Pill } from '@/components/ui/Pill';
import { haversineKm } from '@/constants/campaignLifecycle';
import { reportCategoryLabel, WASTE_TYPES } from '@/constants/reportVerification';
import { getSeverityLevel } from '@/constants/severity';
import { useLocalizedDisplay } from '@/hooks/useLocalizedDisplay';
import { Link } from '@/libs/router';
import { getWasteTypeLabels } from '@/modules/ReportGeneralInformation';
import { formatDistance } from '@/modules/RiskPromptCard';

import { PlaceCard, type PlaceCardState } from './PlaceCard';
import type { Center } from './PlaceMap';

type WastePointCardProps = {
  report: IIncident;
  state: PlaceCardState;
  /** The meeting point, to show how far the waste point is. */
  center: Center | null;
  onToggle: (report: IIncident) => void;
};

/** One approved waste point the meeting point can take. */
const WastePointCard = memo(function WastePointCard({
  report,
  state,
  center,
  onToggle,
}: WastePointCardProps) {
  const { t } = useTranslation();
  const { title } = useLocalizedDisplay();

  const wasteTypes = report.waste_types?.length
    ? report.waste_types.map((v) => t(WASTE_TYPES.find((w) => w.value === v)?.label ?? v))
    : getWasteTypeLabels(report.waste_type, t);
  const distanceKm =
    center && report.latitude != null && report.longitude != null
      ? haversineKm(center, { latitude: report.latitude, longitude: report.longitude })
      : null;
  const severity = getSeverityLevel(report.severity_level);

  return (
    <PlaceCard
      {...state}
      photo={report.image_urls?.[0] ?? report.media_files?.[0]?.url}
      placeholder={<TbPhotoOff size={28} />}
      title={title(report) || t('Untitled report')}
      facts={[
        distanceKm != null && t('{{distance}} away', { distance: formatDistance(distanceKm * 1000) }),
        report.category && t(reportCategoryLabel(report.category) ?? report.category),
        wasteTypes.join(', '),
      ]}
      description={report.detail_address}
      pills={
        severity && (
          <Pill tone={(report.severity_level ?? 0) >= 4 ? 'red' : 'amber'}>
            {t('{{level}} severity', { level: t(severity.label) })}
          </Pill>
        )
      }
      action={
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            size="small"
            variant={state.picked ? 'brown' : 'outlined-brown'}
            className="!text-xs"
            aria-pressed={state.picked}
            onClick={() => onToggle(report)}
          >
            {state.picked ? t('Chosen') : t('Choose waste point')}
          </Button>
          {/* New tab, so the campaign being written stays open (specs/009). */}
          <Link
            href={`/incidents/${report.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-button-accent hover:underline"
          >
            {t('View details')}
            <TbExternalLink aria-hidden size={14} />
          </Link>
        </div>
      }
    />
  );
});

export default WastePointCard;
