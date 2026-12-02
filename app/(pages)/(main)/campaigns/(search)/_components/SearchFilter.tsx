import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TbZoom, TbZoomReset } from 'react-icons/tb';

import { Button } from '@/components/client/shared/Button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/libs/utils';

import {
  CAMPAIGN_SEARCH_DEBOUNCE_MS,
} from '../_services/campaignSearch.service';
import { useCampaignSearch } from '../_context/CampaignSearchContext';

const FILTER_PANEL_CLASS =
  'w-full p-4 md:p-6 border border-[rgba(136,122,71,0.5)] rounded-[10px] bg-white/80 shadow-sm ring-1 ring-white/5 h-fit';

const FILTER_CONTROL_H = '!h-11';

const SEARCH_INPUT_CLASS = cn(
  'pl-10 border border-[rgba(136,122,71,0.5)] focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-[rgba(136,122,71,0.5)]/50 bg-white/50 focus-visible:bg-white transition-all',
  FILTER_CONTROL_H,
);

const RESET_BUTTON_CLASS = cn(
  'w-full md:w-auto border-dashed border-2 hover:border-primary hover:text-primary transition-all gap-2 shrink-0',
  FILTER_CONTROL_H,
);

export function SearchFilter() {
  const { t } = useTranslation();
  const { filters, setFilters, resetFilters } = useCampaignSearch();

  const urlSearch = filters.search ?? '';
  const [searchValue, setSearchValue] = useState(urlSearch);
  const debouncedSearchValue = useDebounce(searchValue, CAMPAIGN_SEARCH_DEBOUNCE_MS);

  // Adopt URL changes made elsewhere (reset, reload, links) — React's "adjust state on prop change".
  const urlKey = urlSearch;
  const [syncedKey, setSyncedKey] = useState(urlKey);
  if (syncedKey !== urlKey) {
    setSyncedKey(urlKey);
    if (searchValue.trim() !== urlSearch) setSearchValue(urlSearch);
  }

  useEffect(() => {
    // Wait until typing settles; also skips the render right after the input was reset from the URL.
    if (debouncedSearchValue !== searchValue) return;
    if (debouncedSearchValue.trim() !== urlSearch) setFilters({ search: debouncedSearchValue });
  }, [debouncedSearchValue, searchValue, setFilters, urlSearch]);

  const onReset = () => {
    resetFilters();
    setSearchValue('');
  };

  return (
    <aside className={cn(FILTER_PANEL_CLASS, 'flex flex-col gap-4 md:flex-row md:items-end')}>
        <Field className="w-full md:min-w-[200px] md:flex-1">
          <FieldLabel className="text-foreground-tertiary font-display-3">{t('Search')}</FieldLabel>
          <div className="relative group">
            <TbZoom className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
            <Input
              className={SEARCH_INPUT_CLASS}
              placeholder={t('Campaign name')}
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
            />
          </div>
        </Field>

        <Button
          type="button"
          variant="outlined-brown"
          className={RESET_BUTTON_CLASS}
          onClick={onReset}
        >
          <span className="flex flex-row items-center justify-center gap-2">
            <TbZoomReset size={16} />
            {t('Reset')}
          </span>
        </Button>
    </aside>
  );
}
