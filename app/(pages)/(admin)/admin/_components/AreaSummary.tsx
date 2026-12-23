import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { IArea } from "@/apis/area/models/area";
import { useAdminLayout } from "@/app/(pages)/(admin)/_context/AdminLayoutContext";
import { Pill } from "@/components/ui/Pill";
import {
  AREA_RISK_LABELS,
  AREA_RISK_TONE,
  AREA_SUGGESTION_LABELS,
  AREA_SUGGESTION_TABS,
  AREA_SUGGESTION_TONE,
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
  const { theme } = useAdminLayout();
  const tab = AREA_SUGGESTION_TABS[area.suggestion];
  const pill = (
    <Pill tone={AREA_SUGGESTION_TONE[area.suggestion]} isDark={theme === "dark"}>
      {t(AREA_SUGGESTION_LABELS[area.suggestion])}
      {tab && <ArrowRight className="size-3 shrink-0" aria-hidden="true" />}
    </Pill>
  );

  if (!tab) return pill;

  return (
    <Link
      href={`/admin/areas/${area.id}?tab=${tab}`}
      // Taller than the tag itself: a 24 px target.
      className="inline-flex min-h-6 items-center rounded-full underline-offset-2 hover:underline hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
    >
      {pill}
    </Link>
  );
}
