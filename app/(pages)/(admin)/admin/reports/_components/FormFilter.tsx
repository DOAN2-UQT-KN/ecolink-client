import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { TbZoom } from "react-icons/tb";

import { Input } from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDebounce } from "@/hooks/useDebounce";
import { STATUS } from "@/constants/status";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { AreaFilterChip } from "@/components/admin/shared/AreaFilterChip";
import { canReviewIn, MODERATION_STATUS_PREFIX, moderationOf, useIncidentContext } from "../_context/IncidentContext";

type FormFieldConfig = {
  key: string;
  label: string;
  render: () => React.ReactNode;
  hint?: string;
};

export function FormFilter() {
  const { t } = useTranslation();
  const { filters, onFilterChange, areaFilter, onRemoveAreaFilter } = useIncidentContext();
  const values = filters;
  const [searchInput, setSearchInput] = useState(values.search);
  const debouncedSearch = useDebounce(searchInput, 500);

  useEffect(() => {
    setSearchInput(values.search);
  }, [values.search]);

  useEffect(() => {
    const next = debouncedSearch.trim();
    if (next !== values.search) {
      onFilterChange({ search: next });
    }
  }, [debouncedSearch, onFilterChange, values.search]);

  const formFields: FormFieldConfig[] = useMemo(() => {
    const statusOptions = [
      { label: t("All"), value: "all" },
      { label: t("Awaiting review"), value: `${MODERATION_STATUS_PREFIX}REVIEW` },
      { label: t("Auto-rejected"), value: `${MODERATION_STATUS_PREFIX}REJECT` },
      { label: t("Checking"), value: String(STATUS.PENDING) },
      { label: t("To Do"), value: String(STATUS.TODO) },
      { label: t("In Progress"), value: String(STATUS.IN_PROGRESS) },
      { label: t("Completed"), value: String(STATUS.COMPLETED) },
      { label: t("Banned"), value: String(STATUS.INACTIVE) },
    ];
    const shownOptions = areaFilter
      ? statusOptions.filter((option) => option.value === "all" || canReviewIn(areaFilter, option.value))
      : statusOptions;

    return [
      {
        key: "search",
        label: t("Search"),
        render: () => (
          <div className="relative">
            <TbZoom className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-10 pl-10 !border !border-input"
              placeholder={t("Name, email, description...")}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
        ),
      },
      {
        key: "status",
        label: t("Status"),
        hint: moderationOf(values.status)
          ? t("Sorted by risk score, highest first")
          : areaFilter
            ? t("Set by the area filter")
            : undefined,
        render: () => (
          <Select
            disabled={shownOptions.length === 1}
            value={values.status}
            onValueChange={(value) => onFilterChange({ status: value })}
          >
            <SelectTrigger className="!h-10 w-full !border !border-input">
              <SelectValue placeholder={t("Select status")} />
            </SelectTrigger>
            <SelectContent>
              {shownOptions.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ),
      },
    ];
  }, [areaFilter, onFilterChange, searchInput, t, values.status]);

  return (
    <div className="space-y-4 rounded-[10px] border border-border bg-card p-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {formFields.map((field) => (
          <Field key={field.key}>
            <FieldLabel className="text-sm font-medium text-foreground-secondary">
              {field.label}
              {field.hint && <InfoTooltip content={field.hint} />}
            </FieldLabel>
            {field.render()}
          </Field>
        ))}
      </div>
      {areaFilter && <AreaFilterChip filter={areaFilter} onRemove={onRemoveAreaFilter} />}
    </div>
  );
}
