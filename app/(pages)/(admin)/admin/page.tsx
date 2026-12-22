import { useTranslation } from "react-i18next";

import { useGetAreas } from "@/apis/area/getAreas";
import { AccessRefused } from "@/components/admin/shared/AccessRefused";
import { formattedDate } from "@/utils/formattedDate";

import { AreaTable } from "./_components/AreaTable";

export default function AdminDashboardPage() {
  const { t } = useTranslation();
  const { data, isLoading, error, refetch } = useGetAreas();
  const publishedAt = data?.data?.forecast?.published_at;

  if (error?.status === 403) return <AccessRefused />;

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-display-6 font-semibold">{t("Area dashboard")}</h2>
        {publishedAt && (
          <p className="text-sm text-muted-foreground">
            {t("Forecast published on {{date}}", { date: formattedDate(publishedAt) })}
          </p>
        )}
      </div>

      <AreaTable
        areas={data?.data?.items ?? []}
        outside={data?.data?.outside}
        loading={isLoading}
        error={error ? t("Could not load areas.") : null}
        onRetry={() => void refetch()}
      />

      <p className="text-xs text-muted-foreground">
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className="underline-offset-4 hover:underline"
        >
          {t("Ward boundaries © OpenStreetMap contributors")}
        </a>
      </p>
    </div>
  );
}
