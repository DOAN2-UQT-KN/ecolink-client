import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useGetAreas } from "@/apis/area/getAreas";
import { Button } from "@/components/ui/button";

import type { AreaListFilter } from "./useAreaListFilter";

const VIEW_LABELS: Record<string, string> = {
  awaiting: "Awaiting moderation",
  approved: "Approved_area",
  unhandled: "Unhandled",
  verified: "Verified",
  upcoming: "Upcoming",
  cleaned: "Campaigns with a cleanup",
};

/** Says that a list is narrowed to one area, and takes the filter away. */
export function AreaFilterChip({ filter, onRemove }: { filter: AreaListFilter; onRemove: () => void }) {
  const { t } = useTranslation();
  const { data } = useGetAreas();
  const name = data?.data?.items.find((area) => String(area.id) === filter.area_id)?.name ?? `#${filter.area_id ?? "?"}`;
  const label = [
    `${t("Area")}: ${name}`,
    VIEW_LABELS[filter.area_view ?? ""] && t(VIEW_LABELS[filter.area_view ?? ""]),
    filter.month?.split("-").reverse().join("/"),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="h-auto min-h-8 max-w-full gap-2 rounded-full text-left whitespace-normal"
      aria-label={`${t("Remove filter")}: ${label}`}
      onClick={onRemove}
    >
      {label}
      <X className="size-4 shrink-0" aria-hidden="true" />
    </Button>
  );
}
