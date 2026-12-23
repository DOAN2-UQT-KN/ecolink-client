import type { ControllerRenderProps } from "react-hook-form";
import { useTranslation } from "react-i18next";

import type { useGetAreaOrganizations } from "@/apis/area/getAreaOrganizations";
import type { IAreaOrganization } from "@/apis/area/models/area";
import { DataTable, type DataTableColumn } from "@/components/admin/shared/DataTable";
import { Checkbox } from "@/components/ui/checkbox";
import { OperatingAreaList } from "@/components/ui/OperatingAreaList";
import { formattedDate } from "@/utils/formattedDate";

import { canBeAsked, type SupportFormValues } from "../_services/support-request.service";
import { InfoTooltip } from "./InfoTooltip";
import { OrganizationCell } from "./OrganizationCell";
import { useClampPage, type usePageParams } from "./usePageParams";

// The shared Checkbox is the client brand's olive; admin controls are neutral.
const CHECKBOX_CLASS =
  "mx-auto flex border-muted-foreground/60 focus-visible:border-primary focus-visible:ring-primary/30 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary";

function RecentRequestsTitle() {
  const { t } = useTranslation();

  return (
    <span className="inline-flex items-center gap-1">
      {t("Requests received")}
      <InfoTooltip
        label={t("About requests received")}
        text={t("Support requests the organization received in the last 7 days, across all areas")}
      />
    </span>
  );
}

interface OrganizationTableProps {
  field: ControllerRenderProps<SupportFormValues, "organizations">;
  list: ReturnType<typeof useGetAreaOrganizations>;
  paging: ReturnType<typeof usePageParams>;
  /** Shows the checkbox column. */
  selecting: boolean;
  disabled: boolean;
}

export function OrganizationTable({ field, list, paging, selecting, disabled }: OrganizationTableProps) {
  const { t, i18n } = useTranslation();
  const { page, limit, onPageChange, onPageSizeChange } = paging;
  useClampPage(list.data?.data?.total_pages, page, onPageChange);
  const kmFormat = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 });
  const organizations = list.data?.data?.items ?? [];
  const firstSelectable = organizations.find(canBeAsked)?.id;

  const columns: DataTableColumn<IAreaOrganization>[] = [
    {
      key: "select",
      // Named for screen readers only; the column is just the checkbox and its padding.
      title: <span className="sr-only">{t("Select")}</span>,
      width: 40,
      className: "text-center [&:has([role=checkbox])]:pr-3",
      render: (_value, item) => (
        <Checkbox
          className={CHECKBOX_CLASS}
          ref={item.id === firstSelectable ? field.ref : undefined}
          aria-label={t("Select {{name}}", { name: item.name })}
          aria-describedby={canBeAsked(item) ? undefined : `asked-${item.id}`}
          disabled={!canBeAsked(item) || disabled}
          checked={canBeAsked(item) && field.value.some((selected) => selected.id === item.id)}
          onCheckedChange={(checked) =>
            field.onChange(
              checked === true
                ? [
                    ...field.value,
                    { id: item.id, name: item.name, logo_url: item.logo_url, contact_email: item.contact_email },
                  ]
                : field.value.filter((selected) => selected.id !== item.id),
            )
          }
        />
      ),
    },
    {
      key: "name",
      title: t("Organization"),
      className: "min-w-56 whitespace-normal md:w-[38%]",
      render: (_value, item) => (
        <OrganizationCell name={item.name} logoUrl={item.logo_url} email={item.contact_email}>
          {!canBeAsked(item) && (
            <p id={`asked-${item.id}`} className="text-xs text-muted-foreground">
              {t("Asked about this area on {{date}}. Can be asked again from {{next}}.", {
                date: formattedDate(item.last_asked_at ?? undefined, true),
                next: formattedDate(item.next_allowed_at ?? undefined, true),
              })}
            </p>
          )}
        </OrganizationCell>
      ),
    },
    {
      key: "areas",
      title: t("Operating areas"),
      className: "min-w-40 whitespace-normal",
      render: (_value, item) => (
        <>
          {item.distance_km !== null && (
            <p className="text-xs text-muted-foreground">
              {item.registered
                ? t("Registered in this area")
                : item.distance_km === 0
                  ? t("Borders this area")
                  : t("{{km}} km from this area", { km: kmFormat.format(item.distance_km) })}
            </p>
          )}
          <OperatingAreaList areas={item.operating_areas} max={2} />
        </>
      ),
    },
    {
      key: "recent",
      title: <RecentRequestsTitle />,
      className: "text-center tabular-nums md:w-52",
      render: (_value, item) => item.recent_request_count,
    },
  ];

  return (
    <DataTable<IAreaOrganization>
      columns={selecting ? columns : columns.filter((column) => column.key !== "select")}
      data={organizations}
      rowKey="id"
      loading={list.isLoading}
      loadingRowCount={3}
      error={list.error ? t("Could not load organizations.") : null}
      onRetry={() => void list.refetch()}
      emptyTitle={t("There is no organization that can be notified yet.")}
      pagination={{ page, pageSize: limit, total: list.data?.data?.total ?? 0, onPageChange, onPageSizeChange }}
    />
  );
}
