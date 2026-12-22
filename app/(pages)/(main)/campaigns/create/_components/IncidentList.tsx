import { memo, useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWatch } from 'react-hook-form';

import { useGetReports } from '@/apis/incident/getReport';
import { IIncident } from '@/apis/incident/models/incident';
import { useGetSavedResources } from '@/apis/saved-resource/getSavedResource';
import { CollapsibleCard } from '@/components/client/shared/CollapsibleCard';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { InfoTooltip } from '@/components/ui/InfoTooltip';
import { STATUS } from '@/constants/status';
import { Inbox } from 'lucide-react';

import { useCampaign } from '../_context/CampaignContext';
import { mapResourceToIncident } from '../_services/campaign.service';
import { haversineKm } from '@/constants/campaignLifecycle';
import { formCardClass } from '../_services/fieldStyles';
import AreaSuggestions, { INITIAL_AREA_SEARCH, type AreaSearch } from './AreaSuggestions';
import { PlaceBrowser } from './PlaceBrowser';
import type { Center } from './PlaceMap';
import WastePointCard from './WastePointCard';

const SAVED_QUERY_PARAMS = {
  page: 1,
  limit: 20,
  resource_type: 'report',
  sort_by: 'created_at',
  sort_order: 'desc',
};

const TABS = [
  { value: 'areas', label: 'Area suggestions' },
  { value: 'explore', label: 'Explore' },
  { value: 'saved', label: 'Saved' },
];

/**
 * Waste points of one meeting point: suggested areas to move it to, then the approved reports
 * inside its radius that no other point picked.
 */
const IncidentList = memo(function IncidentList({ index }: { index: number }) {
  const { t } = useTranslation();
  const { form, takenReportIds, campaign } = useCampaign();
  const REPORTS = `meeting_points.${index}.reports` as const;
  const watchedReports = useWatch({ control: form.control, name: REPORTS });
  const selectedReports = useMemo(() => watchedReports ?? [], [watchedReports]);
  const [activeTab, setActiveTab] = useState(selectedReports.length > 0 ? 'explore' : 'areas');
  const [areaSearch, setAreaSearch] = useState<AreaSearch>(INITIAL_AREA_SEARCH);
  const points = useWatch({ control: form.control, name: 'meeting_points' });
  const point = points[index];
  const radiusKm = Number(point?.radius_km) || 0;
  const reportError = form.formState.errors.meeting_points?.[index]?.reports;

  const setSelectedReports = useCallback(
    (reports: IIncident[]) => {
      form.setValue(REPORTS, reports, { shouldDirty: true });
      form.clearErrors(REPORTS);
    },
    [REPORTS, form],
  );

  const pickedElsewhere = useMemo(
    () =>
      new Set(
        points.flatMap((p, i) => (i === index ? [] : p.reports.map((r) => r.id))),
      ),
    [index, points],
  );
  const hasLocation = point?.latitude != null && point?.longitude != null;

  // Query params need no memo: TanStack Query hashes the key.
  const reportsQueryParams = {
    page: 1,
    limit: 50,
    status: STATUS.TODO,
    ...(hasLocation
      ? {
          latitude: point?.latitude,
          longitude: point?.longitude,
          max_distance: Math.max(1, Math.round(radiusKm * 1000)),
        }
      : {}),
  };

  const { data: reportsData, isLoading: isReportsLoading } = useGetReports(reportsQueryParams, {
    staleTime: 60_000,
  });
  const { data: savedData, isLoading: isSavedLoading } = useGetSavedResources(SAVED_QUERY_PARAMS, {
    staleTime: 60_000,
  });

  const isSelectable = useCallback(
    (report: IIncident) => {
      if (pickedElsewhere.has(report.id)) return false;
      // Reports this campaign already holds are no longer TODO, but stay selectable.
      const ownedByThis = campaign?.id && campaign.reports?.some((r) => r.id === report.id);
      if (report.status !== STATUS.TODO && !ownedByThis) return false;
      if (!hasLocation || report.latitude == null || report.longitude == null) return !hasLocation;
      return (
        haversineKm(
          { latitude: point!.latitude as number, longitude: point!.longitude as number },
          { latitude: report.latitude, longitude: report.longitude },
        ) <= radiusKm
      );
    },
    [campaign, hasLocation, pickedElsewhere, point, radiusKm],
  );

  const exploreReports = useMemo(
    () => (reportsData?.data?.reports ?? []).filter(isSelectable),
    [isSelectable, reportsData?.data?.reports],
  );
  const savedReports = useMemo(() => {
    const resources = savedData?.data?.saved_resource;
    const resourceArray = Array.isArray(resources?.items) ? resources?.items : [];
    return resourceArray
      .map((resource) => mapResourceToIncident(resource))
      .filter((report): report is IIncident => Boolean(report))
      .filter(isSelectable);
  }, [isSelectable, savedData?.data]);

  const isLoading = activeTab === 'saved' ? isSavedLoading : isReportsLoading;

  // Picked reports stay listed so they can be unpicked, even when out of the radius or locked;
  // the others keep their place, so a card does not jump when picked.
  const currentReports = useMemo(() => {
    const list = activeTab === 'saved' ? savedReports : exploreReports;
    const listed = new Set(list.map((r) => r.id));
    return [...selectedReports.filter((r) => !listed.has(r.id)), ...list];
  }, [activeTab, exploreReports, savedReports, selectedReports]);

  const toggleReport = (report: IIncident) =>
    setSelectedReports(
      selectedReports.some((r) => r.id === report.id)
        ? selectedReports.filter((r) => r.id !== report.id)
        : [...selectedReports, report],
    );

  const takenReports = selectedReports.filter((r) => takenReportIds.includes(r.id));
  const tooltip =
    activeTab === 'areas'
      ? t(
          'Areas ranked by free waste points, severity, waiting time and distance; the forecast only adds priority and never creates waste points.',
        )
      : hasLocation &&
        t('Approved waste points within {{km}} km of this meeting point', { km: radiusKm });

  const reportsContent = (
    <WastePointList
      reports={currentReports}
      isLoading={isLoading}
      selectedReports={selectedReports}
      center={
        hasLocation
          ? { latitude: point.latitude as number, longitude: point.longitude as number }
          : null
      }
      onToggle={toggleReport}
    />
  );

  return (
    <div className="flex flex-col gap-2">
      <CollapsibleCard
        className={formCardClass}
        title={
          <span className="flex items-center gap-2 font-display-5">
            {t('Waste points')} ({selectedReports.length})
            {tooltip && <InfoTooltip content={tooltip} />}
          </span>
        }
      >
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full gap-4">
          <TabsList className="!h-auto w-full flex-wrap rounded-[8px] border border-[rgba(136,122,71,0.5)] bg-background-primary/10">
            {TABS.map(({ value, label }) => (
              <TabsTrigger
                key={value}
                value={value}
                className="rounded-[8px] px-4 py-2 h-full data-active:bg-background data-active:shadow-sm transition-all !font-display-1"
              >
                {t(label)}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="areas">
            <AreaSuggestions index={index} search={areaSearch} onSearchChange={setAreaSearch} />
          </TabsContent>
          <TabsContent value="explore">{reportsContent}</TabsContent>
          <TabsContent value="saved">{reportsContent}</TabsContent>
        </Tabs>
      </CollapsibleCard>

      {/* Outside the card, so problems stay visible when it is folded. */}
      {takenReports.length > 0 && (
        <span className="text-xs font-medium text-destructive">
          {t('Some waste points were just taken by another campaign. Remove the ones marked in red.')}
        </span>
      )}
      {takenReports.map((r) => (
        <button
          key={r.id}
          type="button"
          className="w-fit text-left text-xs text-destructive underline"
          onClick={() => toggleReport(r)}
        >
          {t('Remove')}: {r.title ?? r.id}
        </button>
      ))}
      {reportError?.message && (
        <span className="text-xs font-medium text-destructive">{reportError.message}</span>
      )}
    </div>
  );
});

function WastePointList({
  reports,
  isLoading,
  selectedReports,
  center,
  onToggle,
}: {
  reports: IIncident[];
  isLoading: boolean;
  selectedReports: IIncident[];
  center: Center | null;
  onToggle: (report: IIncident) => void;
}) {
  const { t } = useTranslation();

  if (isLoading) return <Skeleton className="h-[460px] w-full rounded-[10px]" />;

  return (
    <div className="flex flex-col gap-3">
      {!center && (
        <span className="text-sm text-foreground-tertiary">
          {t('Pick the meeting point location first to see waste points nearby')}
        </span>
      )}
      {reports.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Inbox className="h-8 w-8 text-muted-foreground" />
            </EmptyMedia>
            <EmptyTitle>{t('No incidents found')}</EmptyTitle>
            <EmptyDescription>{t('Try another tab or check back later.')}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <PlaceBrowser
          center={center}
          places={reports.map((report) => ({
            key: report.id,
            latitude: report.latitude,
            longitude: report.longitude,
            filled: true,
            picked: selectedReports.some((r) => r.id === report.id),
          }))}
          renderCard={(i, state) => (
            <WastePointCard
              key={reports[i].id}
              report={reports[i]}
              state={state}
              center={center}
              onToggle={onToggle}
            />
          )}
        />
      )}
    </div>
  );
}

export default IncidentList;
