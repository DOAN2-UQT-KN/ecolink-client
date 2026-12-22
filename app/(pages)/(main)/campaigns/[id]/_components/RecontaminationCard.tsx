import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { TbMapPin } from 'react-icons/tb';

import type { ICampaign } from '@/apis/campaign/models/campaign';
import type { IRecontaminationCell, RiskTier } from '@/apis/campaign/models/recontamination';
import { useCampaignRecontamination } from '@/apis/campaign/getCampaignRecontamination';
import { CollapsibleCard } from '@/components/client/shared/CollapsibleCard';
import { Pill, type PillTone } from '@/components/ui/Pill';
import { Skeleton } from '@/components/ui/skeleton';
import { formattedDate } from '@/utils/formattedDate';

const TIER_LABEL: Record<RiskTier, string> = {
  high: 'High risk area',
  medium: 'Medium risk area',
  low: 'Low risk area',
};
const AREA_STATUS_ANCHOR = 'area-status';

const TIER_TONE: Record<RiskTier, PillTone> = { high: 'red', medium: 'amber', low: 'green' };

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-border bg-white/70 px-3 py-2">
      <p className="text-xs text-foreground-tertiary">{label}</p>
      <p className="text-lg font-semibold text-foreground-primary">{value}</p>
    </div>
  );
}

function CellRow({ cell }: { cell: IRecontaminationCell }) {
  const { t } = useTranslation('common');
  const cameBack = cell.recurrence_count > 0;
  return (
    <li className="flex flex-col gap-1 border-b border-border py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-foreground-primary">
          {t('Cleaned on {{date}}', { date: formattedDate(cell.cleaned_at) })}
          {cell.outcome === 'partial' ? ` · ${t('partly cleaned')}` : ''}
        </p>
        <p className={cameBack ? 'text-red-700' : 'text-emerald-700'}>
          {cameBack
            ? t('Trash came back after {{days}} days ({{n}} verified reports)', {
                days: cell.days_to_first_recurrence,
                n: cell.recurrence_count,
              })
            : t('No trash reported back yet')}
        </p>
        {cell.recleaned_at ? (
          <p className="text-foreground-tertiary">
            {t('Cleaned again by another campaign on {{date}}', { date: formattedDate(cell.recleaned_at) })}
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {cell.risk ? (
          <Pill tone={TIER_TONE[cell.risk.tier]}>{t(TIER_LABEL[cell.risk.tier])}</Pill>
        ) : null}
        <a
          href={`https://www.google.com/maps?q=${cell.center_lat},${cell.center_lng}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-button-accent hover:underline"
        >
          <TbMapPin className="size-4" aria-hidden />
          {t('Map')}
        </a>
      </div>
    </li>
  );
}

/**
 * UC03, on a completed campaign: whether trash came back where it cleaned (verified reports made
 * after the cleanup) and how exposed each area is by the risk model. Read-only; separate from the
 * 72 h result verification. The risk is a rank in the model's run, never shown as a percentage.
 */
export function RecontaminationCard({ campaign }: { campaign: ICampaign }) {
  const { t } = useTranslation('common');
  const { data, isLoading, isError } = useCampaignRecontamination(campaign.id, {
    enabled: Boolean(campaign.id),
    retry: false,
  });
  const view = data?.data;
  const ref = useRef<HTMLDivElement>(null);

  // [Xem tình trạng] of the re-contamination notice opens /campaigns/:id#area-status.
  useEffect(() => {
    if (window.location.hash === `#${AREA_STATUS_ANCHOR}` && view) {
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [view]);

  return (
    <div id={AREA_STATUS_ANCHOR} ref={ref} className="scroll-mt-20">
    <CollapsibleCard title={t('Area status after the campaign')}>
      {isLoading ? (
        <Skeleton className="h-24 w-full" />
      ) : isError || !view ? (
        <p className="text-sm text-foreground-tertiary">{t('Could not load the area status')}</p>
      ) : view.summary.cells_cleaned === 0 ? (
        <p className="text-sm text-foreground-tertiary">{t('No cleaned area was recorded for this campaign.')}</p>
      ) : (
        <div className="flex flex-col gap-4 text-sm">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Stat label={t('Areas cleaned')} value={view.summary.cells_cleaned} />
            <Stat label={t('Trash points handled')} value={view.summary.reports_handled} />
            <Stat label={t('Areas where trash came back')} value={view.summary.cells_with_recurrence} />
            <Stat label={t('High risk areas')} value={view.risk_model_version ? view.summary.high_risk_cells : '—'} />
            <Stat
              label={t('Median days until trash came back')}
              value={view.summary.median_days_to_first_recurrence ?? '—'}
            />
          </div>
          <ul>
            {view.cells.map((cell) => (
              <CellRow key={cell.cell_key} cell={cell} />
            ))}
          </ul>
          <p className="text-xs text-foreground-tertiary">
            {t(
              'An area is a 100 m cell. Only verified reports made after the cleanup count. The risk level ranks the area among all areas scored by the trash risk model; it is not a probability.',
            )}
          </p>
        </div>
      )}
    </CollapsibleCard>
    </div>
  );
}
