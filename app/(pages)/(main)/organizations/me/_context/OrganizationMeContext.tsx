import React, { ReactNode, useCallback, useMemo, useState } from "react";
import { useGetMyOrganizations } from "@/apis/organization/getMyOrganizations";
import type { IGetMyOrganizationsRequest } from "@/apis/organization/models/getMyOrganizations";
import { OrganizationSearchContext } from "../../(search)/_context/OrganizationSearchContext";

type SearchFilters = Pick<IGetMyOrganizationsRequest, "search" | "sort_by" | "sort_order">;

const DEFAULT_FILTERS: SearchFilters = {
  search: "",
  sort_by: "created_at",
  sort_order: "desc",
};

/** Feeds the shared organization card listing with the user's memberships (Owner / Legal representative excluded). */
export const OrganizationMeProvider = ({ children }: { children: ReactNode }) => {
  const [pagination, setPagination] = useState({ current: 1, pageSize: 12 });
  const [filters, setFiltersState] = useState<SearchFilters>(DEFAULT_FILTERS);

  const setFilters = useCallback((next: Partial<SearchFilters>) => {
    setFiltersState((prev) => ({ ...prev, ...next }));
    setPagination((prev) => ({ ...prev, current: 1 }));
  }, []);

  const resetFilters = useCallback(() => {
    setFiltersState(DEFAULT_FILTERS);
    setPagination((prev) => ({ ...prev, current: 1 }));
  }, []);

  const { data, isLoading, refetch } = useGetMyOrganizations({
    is_owner: false,
    search: filters.search?.trim() || undefined,
    sort_by: filters.sort_by,
    sort_order: filters.sort_order,
    page: pagination.current,
    limit: pagination.pageSize,
  });

  const organizations = useMemo(() => data?.data?.organizations ?? [], [data]);
  const total = data?.data?.total ?? 0;

  const value = useMemo(
    () => ({
      organizations,
      isLoading,
      total,
      pagination,
      setPagination,
      filters,
      setFilters,
      resetFilters,
      refetch,
    }),
    [organizations, isLoading, total, pagination, filters, setFilters, resetFilters, refetch],
  );

  return (
    <OrganizationSearchContext.Provider value={value}>
      {children}
    </OrganizationSearchContext.Provider>
  );
};
