/** A filtered admin list. The server reads the same parameter names. */
export const areaListHref = (
  list: "reports" | "campaigns",
  areaId: number,
  view: string,
  extra: Record<string, string | number> = {},
) =>
  `/admin/${list}?${new URLSearchParams({
    area_id: String(areaId),
    area_view: view,
    ...Object.fromEntries(Object.entries(extra).map(([key, value]) => [key, String(value)])),
  })}`;

export const NEW_TAB = { target: "_blank", rel: "noopener noreferrer" } as const;
