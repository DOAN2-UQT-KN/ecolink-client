import { useTranslation } from "react-i18next";

import type { IArea } from "@/apis/area/models/area";
import { useAdminLayout } from "@/app/(pages)/(admin)/_context/AdminLayoutContext";
import { Pill } from "@/components/ui/Pill";
import {
  AREA_RISK_LABELS,
  AREA_RISK_TONE,
  AREA_SUGGESTION_LABELS,
  AREA_SUGGESTION_TABS,
} from "@/constants/area";
import { Link } from "@/libs/router";

export function AreaRiskPill({ level }: { level: IArea["risk_level"] }) {
  const { t } = useTranslation();
  const { theme } = useAdminLayout();

  return (
    <Pill tone={AREA_RISK_TONE[level]} isDark={theme === "dark"}>
      {t(AREA_RISK_LABELS[level])}
    </Pill>
  );
}

export function AreaSuggestionLink({ area }: { area: IArea }) {
  const { t } = useTranslation();
  const tab = AREA_SUGGESTION_TABS[area.suggestion];
  const label = t(AREA_SUGGESTION_LABELS[area.suggestion]);

  if (!tab) return <span className="text-muted-foreground">{label}</span>;

  return (
    <Link href={`/admin/areas/${area.id}?tab=${tab}`} className="underline underline-offset-4">
      {label}
    </Link>
  );
}
