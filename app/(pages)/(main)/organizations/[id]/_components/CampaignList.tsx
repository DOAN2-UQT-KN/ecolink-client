import React, { memo, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Inbox, LayoutGrid, List } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { useGetCampaigns } from '@/apis/campaign/getCampaigns';
import { CreateCampaignButton } from '@/components/client/shared/CreateCampaignButton';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CAMPAIGN_STATUS } from '@/constants/campaignLifecycle';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/libs/utils';
import { useRouter } from '@/libs/router';

import { useOrganizationDetail } from '../_hooks/useOrganizationDetail';
import SummaryCampaignCard from '@/components/client/shared/SummaryCampaignCard';
import { CampaignTable } from './CampaignTable';
import { isOwnerRole } from '@/apis/organization/models/organization';

const STATUS_OPTIONS = [
  { labelKey: 'All', value: 'all' },
  { labelKey: 'Draft', value: String(CAMPAIGN_STATUS.DRAFT) },
  { labelKey: 'Pending review', value: String(CAMPAIGN_STATUS.PENDING_REVIEW) },
  { labelKey: 'Needs revision', value: String(CAMPAIGN_STATUS.NEEDS_REVISION) },
  { labelKey: 'Upcoming', value: String(CAMPAIGN_STATUS.UPCOMING) },
  { labelKey: 'Active', value: String(CAMPAIGN_STATUS.ACTIVE) },
  { labelKey: 'Waiting Confirmed', value: String(CAMPAIGN_STATUS.PENDING_COMPLETION) },
  { labelKey: 'Completed', value: String(CAMPAIGN_STATUS.COMPLETED) },
  { labelKey: 'Rejected', value: String(CAMPAIGN_STATUS.BLOCKED) },
  { labelKey: 'Expired', value: String(CAMPAIGN_STATUS.EXPIRED) },
  { labelKey: 'Cancelled', value: String(CAMPAIGN_STATUS.CANCELLED) },
] as const;

type CampaignViewMode = 'cards' | 'list';

const VIEW_MODE_STORAGE_KEY = 'org-campaigns-view-mode';
const VIEW_MODE_TRIGGER_CLASS =
  'gap-1.5 rounded-[8px] px-3 py-1.5 h-full data-active:bg-background data-active:shadow-sm transition-all !font-display-1';

function readViewMode(): CampaignViewMode {
  try {
    return localStorage.getItem(VIEW_MODE_STORAGE_KEY) === 'list' ? 'list' : 'cards';
  } catch {
    return 'cards';
  }
}

export const CampaignList = memo(function CampaignList({
  enabled,
  withFilters = false,
}: {
  enabled: boolean;
  withFilters?: boolean;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const { organizationId, organization, permissions } = useOrganizationDetail();
  const [page, setPage] = useState(1);
  const [viewMode, setViewModeState] = useState<CampaignViewMode>(readViewMode);
  const setViewMode = (mode: CampaignViewMode) => {
    setViewModeState(mode);
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {
      // Remembering the choice is a convenience only.
    }
  };
  const [searchValue, setSearchValue] = useState('');
  const [status, setStatus] = useState('all');
  const search = useDebounce(searchValue, 500).trim();
  const canCreateCampaign = Boolean(permissions?.can_create_campaign);

  const request = useMemo(
    () => ({
      organizationId,
      page,
      limit: 10,
      ...(withFilters && search ? { search } : {}),
      ...(withFilters && status !== 'all' ? { status: Number(status) } : {}),
    }),
    [organizationId, page, withFilters, search, status],
  );

  const { data, isLoading, isError } = useGetCampaigns(request, {
    enabled: enabled && Boolean(organizationId),
  });

  const campaigns = data?.data?.campaigns ?? [];
  const pagination = {
    current: data?.data?.page ?? page,
    pageSize: data?.data?.limit ?? 10,
    total: data?.data?.total ?? 0,
  };
  const totalPages = Math.ceil(pagination.total / pagination.pageSize);

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages || isLoading) {
      return;
    }
    setPage(newPage);
  };

  const changeFilter = (apply: () => void) => {
    apply();
    setPage(1);
  };

  if (!organization) {
    return null;
  }

  return (
    <div className="w-full min-h-[220px] rounded-xl border border-[rgba(136,122,71,0.35)] bg-white/60 p-6 shadow-sm">
      {/* <div className="text-sm font-medium text-foreground">{t("Campaign")}</div> */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={viewMode} onValueChange={(v) => setViewMode(v === 'list' ? 'list' : 'cards')}>
          <TabsList
            aria-label={t('View mode')}
            className="border border-[rgba(136,122,71,0.5)] rounded-[8px] bg-background-primary/10"
          >
            <TabsTrigger value="cards" className={VIEW_MODE_TRIGGER_CLASS}>
              <LayoutGrid className="h-4 w-4" />
              {t('Cards')}
            </TabsTrigger>
            <TabsTrigger value="list" className={VIEW_MODE_TRIGGER_CLASS}>
              <List className="h-4 w-4" />
              {t('List')}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {canCreateCampaign ? (
          <CreateCampaignButton
            organizationId={organizationId}
            label={t('Create campaign')}
            onClick={() =>
              router.push(`/campaigns/create?organizationId=${encodeURIComponent(organizationId)}`)
            }
          />
        ) : null}
      </div>
      {withFilters ? (
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Select value={status} onValueChange={(v) => changeFilter(() => setStatus(v))}>
            <SelectTrigger
              aria-label={t('Status')}
              className="!h-10 w-full border-[rgba(136,122,71,0.5)] py-0 !font-display-1 lg:w-[220px]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {t(item.labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            value={searchValue}
            onChange={(e) => changeFilter(() => setSearchValue(e.target.value))}
            placeholder={t('Search by title...')}
            className="h-10 w-full border-[rgba(136,122,71,0.5)] text-base !font-display-1 lg:w-[300px]"
          />
        </div>
      ) : null}
      {isError ? (
        <p className="mt-2 text-sm text-destructive">{t('Could not load campaigns.')}</p>
      ) : viewMode === 'list' ? (
        <div className="mt-4">
          <CampaignTable
            canManage={isOwnerRole(organization.my_role)}
            campaigns={campaigns}
            loading={isLoading}
            pagination={pagination}
            onPageChange={handlePageChange}
          />
        </div>
      ) : isLoading ? (
        <div className="mt-4 space-y-3">
          <Skeleton className="h-12 w-full rounded-lg" />
          <Skeleton className="h-12 w-full rounded-lg" />
          <Skeleton className="h-12 w-full rounded-lg" />
        </div>
      ) : campaigns.length === 0 ? (
        <div className="mt-2 flex justify-center py-8">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Inbox className="h-10 w-10 text-muted-foreground" />
              </EmptyMedia>
              <EmptyTitle>{t('No campaigns found.')}</EmptyTitle>
              <EmptyDescription>{t('There are no campaigns for this group yet.')}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      ) : (
        <>
          <ul className="mt-4">
            {campaigns.map((c) => (
              <li
                key={c.id}
                className="py-3 first:pt-0 last:pb-0 text-sm font-medium text-foreground"
              >
                <SummaryCampaignCard campaign={c} />
              </li>
            ))}
          </ul>

          {pagination.total > 0 && (
            <div className="mt-4 flex items-center justify-between gap-4 px-6 py-3">
              <button
                onClick={() => handlePageChange(pagination.current - 1)}
                disabled={pagination.current <= 1 || isLoading}
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#887A47]/50 px-4 py-2 text-sm font-medium text-button-accent transition-all duration-200 hover:bg-[#887A47]/5 disabled:cursor-not-allowed disabled:opacity-40',
                )}
              >
                <ChevronLeft className="h-4 w-4" />
                {t('Back')}
              </button>

              <div className="hidden items-center overflow-hidden rounded-[8px] border border-[#887A47]/30 bg-white sm:flex">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((currentPage) => {
                    const current = pagination.current;
                    return (
                      currentPage === 1 ||
                      currentPage === totalPages ||
                      (currentPage >= current - 1 && currentPage <= current + 1)
                    );
                  })
                  .map((currentPage, index, array) => {
                    const isLast = index === array.length - 1;
                    const hasGap = index > 0 && array[index - 1] !== currentPage - 1;

                    return (
                      <React.Fragment key={currentPage}>
                        {hasGap && (
                          <div className="border-r border-[#887A47]/30 bg-[#FBFBF8] px-2 py-2 text-[#887A47]/60">
                            ...
                          </div>
                        )}
                        <button
                          onClick={() => handlePageChange(currentPage)}
                          className={cn(
                            'cursor-pointer px-3 py-2 text-sm font-medium transition-all duration-200',
                            !isLast && 'border-r border-[#887A47]/50',
                            pagination.current === currentPage
                              ? 'bg-[#887A47] text-white'
                              : 'bg-white text-[#887A47] hover:bg-[#887A47]/5',
                          )}
                        >
                          {currentPage}
                        </button>
                      </React.Fragment>
                    );
                  })}
              </div>

              <button
                onClick={() => handlePageChange(pagination.current + 1)}
                disabled={pagination.current >= totalPages || isLoading}
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#887A47]/30 px-4 py-2 text-sm font-medium text-button-accent transition-all duration-200 hover:bg-[#887A47]/5 disabled:cursor-not-allowed disabled:opacity-40',
                )}
              >
                {t('Next')}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
});
