import type { ControllerRenderProps } from "react-hook-form";
import { useTranslation } from "react-i18next";

import type { useGetAreaOrganizations } from "@/apis/area/getAreaOrganizations";
import type { IAreaOrganization } from "@/apis/area/models/area";
import { DataTable, type DataTableColumn } from "@/components/admin/shared/DataTable";
import { Checkbox } from "@/components/ui/checkbox";
import { formattedDate } from "@/utils/formattedDate";

import { canBeAsked, type SupportFormValues } from "../_services/support-request.service";

interface OrganizationTableProps {
  field: ControllerRenderProps<SupportFormValues, "organization_ids">;
  list: ReturnType<typeof useGetAreaOrganizations>;
  disabled: boolean;
}

export function OrganizationTable({ field, list, disabled }: OrganizationTableProps) {
  const { t } = useTranslation();
  const organizations = list.data?.data?.items ?? [];
  const firstSelectable = organizations.find(canBeAsked)?.id;

  const columns: DataTableColumn<IAreaOrganization>[] = [
    {
      key: "select",
      title: t("Select"),
      width: 64,
      render: (_value, item) => (
        <Checkbox
          ref={item.id === firstSelectable ? field.ref : undefined}
          aria-label={t("Select {{name}}", { name: item.name })}
          aria-describedby={canBeAsked(item) ? undefined : `asked-${item.id}`}
          disabled={!canBeAsked(item) || disabled}
          checked={canBeAsked(item) && field.value.includes(item.id)}
          onCheckedChange={(checked) =>
            field.onChange(
              checked === true
                ? [...field.value, item.id]
                : field.value.filter((id) => id !== item.id),
            )
          }
        />
      ),
    },
    {
      key: "name",
      title: t("Organization"),
      className: "min-w-36 whitespace-normal",
      render: (_value, item) => (
        <>
          <p className="font-medium [overflow-wrap:anywhere]">{item.name}</p>
          {!canBeAsked(item) && (
            <p id={`asked-${item.id}`} className="text-xs text-muted-foreground">
              {t("Asked about this area on {{date}}. Can be asked again from {{next}}.", {
                date: formattedDate(item.last_asked_at ?? undefined, true),
                next: formattedDate(item.next_allowed_at ?? undefined, true),
              })}
            </p>
          )}
        </>
      ),
    },
    {
      key: "recent",
      title: t("Requests received in the last 7 days"),
      className: "w-32 whitespace-normal tabular-nums",
      render: (_value, item) => item.recent_request_count,
    },
  ];

  return (
    <DataTable<IAreaOrganization>
      columns={columns}
      data={organizations}
      rowKey="id"
      loading={list.isLoading}
      loadingRowCount={3}
      error={list.error ? t("Could not load organizations.") : null}
      onRetry={() => void list.refetch()}
      emptyTitle={t("No organization near this area can receive a request.")}
    />
  );
}
