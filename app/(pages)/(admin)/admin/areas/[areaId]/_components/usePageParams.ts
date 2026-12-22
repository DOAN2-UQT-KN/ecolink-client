import { useEffect } from "react";

import { usePathname, useRouter, useSearchParams } from "@/libs/router";

const PAGE_SIZES = [10, 20, 50, 100];

/** `page` and `limit` of the open tab, kept in the URL so Back restores them. */
export function usePageParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const page = Math.max(1, Math.trunc(Number(searchParams.get("page"))) || 1);
  const rawLimit = Number(searchParams.get("limit"));
  const limit = PAGE_SIZES.includes(rawLimit) ? rawLimit : 20;

  const setParams = (next: { page: number; limit: number }) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", String(next.page));
    params.set("limit", String(next.limit));
    router.replace(`${pathname}?${params}`, { scroll: false });
  };

  return {
    page,
    limit,
    onPageChange: (value: number) => setParams({ page: value, limit }),
    onPageSizeChange: (value: number) => setParams({ page: 1, limit: value }),
  };
}

/** A list that shrank can leave the URL past its last page: go back to the last one. */
export function useClampPage(totalPages: number | undefined, page: number, onPageChange: (page: number) => void) {
  useEffect(() => {
    if (totalPages && page > totalPages) onPageChange(totalPages);
  }, [totalPages, page, onPageChange]);
}
