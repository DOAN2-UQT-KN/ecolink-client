import type { IArea } from "@/apis/area/models/area";
import { AREA_RISK_LABELS, AREA_SUGGESTION_LABELS } from "@/constants/area";

const countBy = <K extends string>(areas: IArea[], labels: Record<K, string>, key: (area: IArea) => K) =>
  (Object.keys(labels) as K[]).map((value) => ({
    value,
    label: labels[value],
    count: areas.filter((area) => key(area) === value).length,
  }));

export function summarizeAreas(areas: IArea[]) {
  return {
    risk: countBy(areas, AREA_RISK_LABELS, (area) => area.risk_level),
    suggestion: countBy(areas, AREA_SUGGESTION_LABELS, (area) => area.suggestion),
    // The sort is stable, so ties keep the server's order.
    mostUnhandled: areas
      .filter((area) => area.unhandled_count > 0)
      .sort((a, b) => b.unhandled_count - a.unhandled_count)
      .slice(0, 5),
  };
}
