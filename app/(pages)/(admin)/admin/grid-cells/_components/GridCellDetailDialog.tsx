import { useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";
import { XIcon } from "lucide-react";

import { useGetGridCells } from "@/apis/grid-cell/getGridCells";
import { useAdminLayout } from "@/app/(pages)/(admin)/_context/AdminLayoutContext";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Link, usePathname, useRouter, useSearchParams } from "@/libs/router";
import { cn } from "@/libs/utils";

import { GridCellDetail } from "./GridCellDetail";

const PARAM = "cell";
// The spot opened by a click in this session: closing it goes back, so history gets no extra step.
let pushedKey: string | null = null;

/** Opens the dialog of one spot: the open spot lives in the URL, so reload and shared links keep it. */
export function useOpenCell() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return useCallback(
    (cellKey: string) => {
      const params = new URLSearchParams(searchParams);
      params.set(PARAM, cellKey);
      pushedKey = cellKey;
      router.push(`${pathname}?${params}`);
    },
    [pathname, router, searchParams],
  );
}

/** `areaId`: the area page it is shown on, whose own name needs no link. */
export function GridCellDetailDialog({ areaId }: { areaId?: number }) {
  const { t } = useTranslation();
  const isDark = useAdminLayout().theme === "dark";
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const cellKey = searchParams.get(PARAM);
  // Kept while the dialog animates out.
  const shownKey = useRef(cellKey);
  if (cellKey) shownKey.current = cellKey;
  const opener = useRef<HTMLElement | null>(null);

  const close = () => {
    if (pushedKey === cellKey) return router.back();
    const params = new URLSearchParams(searchParams);
    params.delete(PARAM);
    router.replace(params.size ? `${pathname}?${params}` : pathname, { scroll: false });
  };

  return (
    <Dialog open={!!cellKey} onOpenChange={(open) => !open && close()}>
      {/* Portalled outside the admin theme wrapper, so it carries the theme itself. */}
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={false}
        className={cn(
          "flex max-h-[85dvh] max-w-[calc(100%-1rem)] flex-col gap-0 overflow-hidden p-0 [--ring:var(--primary)] sm:max-w-3xl",
          isDark ? "dark bg-zinc-900 text-zinc-100" : "bg-zinc-50 text-zinc-900",
        )}
        onOpenAutoFocus={() => {
          opener.current = document.activeElement as HTMLElement | null;
        }}
        // Without a DialogTrigger, Radix would drop focus on the body.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          opener.current?.focus();
        }}
      >
        <DialogHeader className="shrink-0 gap-1 border-b border-border py-3 pr-14 pl-4">
          <DialogTitle className="text-left text-lg font-semibold">{t("Reported spot")}</DialogTitle>
          {shownKey.current && <AreaName cellKey={shownKey.current} areaId={areaId} />}
          <DialogClose asChild>
            <Button type="button" variant="ghost" size="icon-sm" className="absolute top-3 right-3 cursor-pointer">
              <XIcon aria-hidden="true" />
              <span className="sr-only">{t("Close")}</span>
            </Button>
          </DialogClose>
        </DialogHeader>
        <div className="min-h-0 overflow-y-auto p-4">
          {shownKey.current && <GridCellDetail cellKey={shownKey.current} />}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AreaName({ cellKey, areaId }: { cellKey: string; areaId?: number }) {
  // The detail endpoint has no area; the city list has it (the same query as the map, cached).
  // shortcut: only the 500 most reported spots; have the detail endpoint return `area` beyond that.
  const list = useGetGridCells({ page: 1, limit: 500, sort: "submitted" });
  const area = list.data?.data?.items.find((item) => item.cell_key === cellKey)?.area;

  if (!area) return null;
  if (area.id === areaId) return <p className="text-muted-foreground">{area.name}</p>;
  return (
    <Link href={`/admin/areas/${area.id}`} className="w-fit font-medium underline underline-offset-4">
      {area.name}
    </Link>
  );
}
