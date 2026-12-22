import { useTranslation } from "react-i18next";

import { useGetAreaCampaigns } from "@/apis/area/getAreaCampaigns";
import type { IAreaCampaign } from "@/apis/area/models/area";
import { useAdminLayout } from "@/app/(pages)/(admin)/_context/AdminLayoutContext";
import { DataTable, type DataTableColumn } from "@/components/admin/shared/DataTable";
import { CampaignStatusTag } from "@/components/ui/CampaignStatusTag";
import { Link, useRouter } from "@/libs/router";
import { formattedDate } from "@/utils/formattedDate";

import { useClampPage, usePageParams } from "./usePageParams";

export function CampaignsTab({ areaId }: { areaId: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const isDark = useAdminLayout().theme === "dark";
  const { page, limit, onPageChange, onPageSizeChange } = usePageParams();
  const { data, isLoading, error, refetch } = useGetAreaCampaigns(areaId, { page, limit });
  useClampPage(data?.data?.total_pages, page, onPageChange);

  const columns: DataTableColumn<IAreaCampaign>[] = [
    {
      key: "title",
      title: t("Title"),
      className: "min-w-48 whitespace-normal",
      render: (_value, campaign) => (
        <Link
          href={`/campaigns/${campaign.id}`}
          className="font-medium underline-offset-4 hover:underline"
          onClick={(event) => event.stopPropagation()}
        >
          {campaign.title || "—"}
        </Link>
      ),
    },
    {
      key: "organization",
      title: t("Organization"),
      render: (_value, campaign) => campaign.organization_name || "—",
    },
    {
      key: "status",
      title: t("Status"),
      render: (_value, campaign) => <CampaignStatusTag status={campaign.status} isDark={isDark} />,
    },
    {
      key: "first",
      title: t("First day"),
      render: (_value, campaign) => formattedDate(campaign.first_day ?? undefined),
    },
    {
      key: "last",
      title: t("Last day"),
      render: (_value, campaign) => formattedDate(campaign.last_day ?? undefined),
    },
  ];

  return (
    <DataTable<IAreaCampaign>
      columns={columns}
      data={data?.data?.items ?? []}
      rowKey="id"
      loading={isLoading}
      error={error ? t("Could not load campaigns.") : null}
      onRetry={() => void refetch()}
      emptyTitle={t("No upcoming campaigns in this area")}
      onRowClick={(campaign) => router.push(`/campaigns/${campaign.id}`)}
      pagination={{ page, pageSize: limit, total: data?.data?.total ?? 0, onPageChange, onPageSizeChange }}
    />
  );
}
