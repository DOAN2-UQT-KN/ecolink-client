import { useId, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { TbCheck, TbX, TbZoom } from "react-icons/tb";

import { useGetOperatingAreaOptions } from "@/apis/area/getOperatingAreaOptions";
import type { OperatingArea } from "@/apis/area/models/area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/libs/utils";
import { fold } from "@/utils/foldText";

interface OperatingAreaPickerProps {
  /** Id of the search box: point the field's label at it with `htmlFor`. */
  id: string;
  value: OperatingArea[];
  onChange: (areas: OperatingArea[]) => void;
  /** The search box, so that react-hook-form can focus it on an error. */
  ref?: Ref<HTMLInputElement>;
  invalid?: boolean;
}

/** Required multi-select of wards: chips above a search box that controls a listbox. */
export function OperatingAreaPicker({ id, value, onChange, ref, invalid }: OperatingAreaPickerProps) {
  const { t } = useTranslation();
  const { data, isFetching, refetch } = useGetOperatingAreaOptions();
  const [q, setQ] = useState("");
  const [activeId, setActiveId] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const chipsRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const optionId = (areaId: number) => `${listId}-${areaId}`;

  const matches = (data?.data?.items ?? []).filter((area) => fold(area.name).includes(fold(q)));
  const hasMatches = matches.length > 0;
  const chosenIds = new Set(value.map((area) => area.id));
  const focusSearch = () => document.getElementById(id)?.focus();

  const toggle = (area: OperatingArea) => {
    const removing = chosenIds.has(area.id);
    const next = removing ? value.filter((item) => item.id !== area.id) : [...value, area];
    onChange(next);
    setAnnouncement(
      t(removing ? "{{name}} removed. {{count}} chosen." : "{{name}} added. {{count}} chosen.", {
        name: area.name,
        count: next.length,
      }),
    );
  };

  const removeChip = (area: OperatingArea, index: number) => {
    // Move focus before the focused button leaves the page.
    const buttons = chipsRef.current?.querySelectorAll("button");
    const neighbour = buttons?.[index + 1] ?? buttons?.[index - 1];
    if (neighbour) neighbour.focus();
    else focusSearch();
    toggle(area);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    const last = matches.length - 1;
    const current = matches.findIndex((area) => area.id === activeId);
    let target: number;
    switch (event.key) {
      case "Enter":
        event.preventDefault();
        if (current >= 0) toggle(matches[current]);
        return;
      case "ArrowDown":
        target = current >= last ? 0 : current + 1;
        break;
      case "ArrowUp":
        target = current <= 0 ? last : current - 1;
        break;
      case "Home":
        target = 0;
        break;
      case "End":
        target = last;
        break;
      default:
        return;
    }
    if (!hasMatches) return;
    event.preventDefault();
    const area = matches[target];
    setActiveId(area.id);
    document.getElementById(optionId(area.id))?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className="relative flex min-w-0 flex-col gap-2">
      {value.length > 0 && (
        <ul
          ref={chipsRef}
          aria-label={t("Operating areas")}
          className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto overscroll-contain p-1"
        >
          {value.map((area, index) => (
            <li
              key={area.id}
              className="inline-flex max-w-full items-center gap-1 rounded-4xl border border-[rgba(136,122,71,0.5)] pl-3 text-sm"
            >
              <span className="min-w-0 [overflow-wrap:anywhere]">{area.name}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="rounded-full"
                aria-label={t("Remove {{name}}", { name: area.name })}
                onClick={() => removeChip(area, index)}
              >
                <TbX />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative">
        <TbZoom className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={ref}
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={hasMatches}
          aria-controls={hasMatches ? listId : undefined}
          aria-activedescendant={
            matches.some((area) => area.id === activeId) ? optionId(activeId!) : undefined
          }
          aria-required
          aria-invalid={invalid}
          autoComplete="off"
          value={q}
          onChange={(event) => {
            setQ(event.target.value);
            setActiveId(null);
            setAnnouncement("");
          }}
          onKeyDown={handleKeyDown}
          placeholder={t("Search areas")}
          className="border-[rgba(136,122,71,0.5)] pl-9"
        />
      </div>

      <div className="overflow-hidden rounded-md border border-[rgba(136,122,71,0.35)]">
        {hasMatches ? (
          <ul
            id={listId}
            role="listbox"
            aria-label={t("Operating areas")}
            aria-multiselectable
            tabIndex={-1}
            className="max-h-[min(16rem,40dvh)] divide-y divide-border/60 overflow-y-auto overscroll-contain"
          >
            {matches.map((area) => {
              const selected = chosenIds.has(area.id);
              return (
                <li
                  key={area.id}
                  id={optionId(area.id)}
                  role="option"
                  aria-selected={selected}
                  // Keeps the focus in the search box.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setActiveId(area.id);
                    toggle(area);
                  }}
                  className={cn(
                    "flex min-h-10 w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm hover:bg-[rgba(136,122,71,0.08)]",
                    selected && "bg-[rgba(136,122,71,0.12)] font-medium",
                    area.id === activeId && "ring-2 ring-button-accent ring-inset",
                  )}
                >
                  {area.name}
                  {selected && <TbCheck className="size-5 shrink-0 text-button-accent" />}
                </li>
              );
            })}
          </ul>
        ) : data ? (
          <p className="p-3 text-sm text-muted-foreground">{t("No matching area")}</p>
        ) : isFetching ? (
          <p className="p-3 text-sm text-muted-foreground">{t("Loading...")}</p>
        ) : (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
            {t("Could not load the list of areas.")}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                // The button goes away while loading.
                focusSearch();
                void refetch();
              }}
            >
              {t("Retry")}
            </Button>
          </div>
        )}
      </div>

      {/* ODbL: the names come from OpenStreetMap. */}
      <p className="text-xs text-muted-foreground">{t("© OpenStreetMap contributors")}</p>

      <p role="status" className="sr-only">
        {data && !hasMatches ? t("No matching area") : announcement}
      </p>
    </div>
  );
}
