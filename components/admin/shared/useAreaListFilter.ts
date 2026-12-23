import { useMemo } from "react";

import { useSearchParams } from "@/libs/router";

/** As written in the URL: the server validates, and answers 400 to a bad value or combination. */
export interface AreaListFilter {
  area_id?: string;
  area_view?: string;
  month?: string;
}

/** The URL params of the filter, all removed together. */
export const NO_AREA_FILTER = { area_id: undefined, area_view: undefined, month: undefined };

/** `?area_id=&area_view=&month=` of an admin list; undefined when the URL has none of them. */
export function useAreaListFilter() {
  const params = useSearchParams();
  const areaId = params.get("area_id") ?? undefined;
  const view = params.get("area_view") ?? undefined;
  const month = params.get("month") ?? undefined;

  return useMemo<AreaListFilter | undefined>(
    () => (areaId || view || month ? { area_id: areaId, area_view: view, month } : undefined),
    [areaId, view, month],
  );
}
