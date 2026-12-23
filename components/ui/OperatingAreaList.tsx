import { useState } from "react";
import { MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { OperatingArea } from "@/apis/area/models/area";
import { Button } from "@/components/ui/button";

interface OperatingAreaListProps {
  areas: OperatingArea[] | undefined;
  /** Names shown before the "+N more" button. */
  max?: number;
}

export function OperatingAreaList({ areas = [], max = 5 }: OperatingAreaListProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  if (areas.length === 0) {
    return <span className="text-sm text-muted-foreground">{t("Not provided")}</span>;
  }

  return (
    <ul className="flex flex-col gap-1.5 text-left text-sm">
      {(expanded ? areas : areas.slice(0, max)).map((area) => (
        <li key={area.id} className="flex min-w-0 items-start gap-1.5 leading-5">
          <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 opacity-60" />
          <span className="min-w-0 [overflow-wrap:anywhere]">{area.name}</span>
        </li>
      ))}
      {areas.length > max && (
        <li key="toggle">
          <Button
            type="button"
            variant="link"
            size="xs"
            className="px-0 text-inherit underline"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? t("Show less") : t("+{{count}} more", { count: areas.length - max })}
          </Button>
        </li>
      )}
    </ul>
  );
}
