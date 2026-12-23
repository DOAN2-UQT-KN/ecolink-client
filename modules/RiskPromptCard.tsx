import { memo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";

import { useVoteRiskSite } from "@/apis/risk-site/voteRiskSite";
import type { RiskTier, RiskVerdict } from "@/apis/risk-site/models/riskSite";
import { Button } from "@/components/client/shared/Button";
import { Pill, type PillTone } from "@/components/ui/Pill";
import { getAddressFromLatLng, type LatLng } from "@/libs/geocoding";
import { queryClient } from "@/libs/queryClient";
import { cn } from "@/libs/utils";
import { useRouter } from "@/libs/router";
import useAuthStore from "@/stores/useAuthStore";
import showMessage, { MessageLevel, MessageType } from "@/utils/showMessage";

export function formatDistance(m: number): string {
  return m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1)} km`;
}

export const RISK_TIER_TAG: Record<RiskTier, { label: string; tone: PillTone }> = {
  high: { label: "High risk", tone: "red" },
  medium: { label: "Medium risk", tone: "amber" },
  low: { label: "Low risk", tone: "neutral" },
};

export type RiskPromptCell = {
  cell_key: string;
  version: string;
  latitude: number;
  longitude: number;
};

/** Address of a cell's centre; the API only sends coordinates. `null` skips the lookup. */
export function useCellAddress(cell: Pick<RiskPromptCell, "latitude" | "longitude"> | null): string | undefined {
  const { data } = useQuery({
    queryKey: ["reverse-geocode", cell?.latitude.toFixed(5), cell?.longitude.toFixed(5)],
    queryFn: () => getAddressFromLatLng(cell!.latitude, cell!.longitude),
    enabled: cell !== null,
    staleTime: Infinity,
    retry: false,
  });
  return data?.detailAddress;
}

type RiskPromptCardProps = {
  cell: RiskPromptCell;
  /** Metres from the user, when their position is known. */
  distanceM?: number | null;
  /** The user's position, sent with the answer when they shared it. */
  observer?: LatLng | null;
  /** Shown as a tag. */
  tier?: RiskTier;
  /** Called once the user answered "none": the caller hides the card. */
  onDone?: (cellKey: string) => void;
  /** Makes the title and address a button that shows the cell on the map. */
  onShow?: (cellKey: string) => void;
  /** The cell is the one picked on the map. */
  selected?: boolean;
};

/**
 * "Khu vực cần kiểm tra · cách bạn X m" with [Có rác] [Không thấy rác]. "Có rác" records the
 * answer and opens the normal report form at the cell: the report is never created from the forecast.
 */
export const RiskPromptCard = memo(function RiskPromptCard({
  cell,
  distanceM,
  observer,
  tier,
  onDone,
  onShow,
  selected = false,
}: RiskPromptCardProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.is_authenticated);
  const { mutateAsync: vote } = useVoteRiskSite();
  const [pending, setPending] = useState<RiskVerdict | null>(null);

  const address = useCellAddress(cell);

  const send = async (verdict: RiskVerdict): Promise<boolean> => {
    try {
      await vote({
        cell_key: cell.cell_key,
        version: cell.version,
        verdict,
        ...(observer && { observer_lat: observer.lat, observer_lng: observer.lng }),
      });
      void queryClient.invalidateQueries({ queryKey: ["risk-cells"] });
      return true;
    } catch {
      return false;
    }
  };

  const requireSignIn = (): boolean => {
    if (isAuthenticated) return false;
    showMessage({ type: MessageType.Toast, level: MessageLevel.Info, title: t("Sign in to send your answer") });
    return true;
  };

  const handleTrash = async () => {
    if (requireSignIn()) return;
    setPending("yes");
    // The answer is only a hint; the report is what counts, so the form opens even if it failed.
    await send("yes");
    setPending(null);
    const params = new URLSearchParams({
      lat: String(cell.latitude),
      lng: String(cell.longitude),
      risk_cell: cell.cell_key,
      risk_version: cell.version,
    });
    router.push(`/incidents/create?${params.toString()}`);
  };

  const handleNoTrash = async () => {
    if (requireSignIn()) return;
    setPending("no");
    const ok = await send("no");
    setPending(null);
    showMessage({
      type: MessageType.Toast,
      level: ok ? MessageLevel.Success : MessageLevel.Error,
      title: ok ? t("Thanks, your answer was sent") : t("Could not send your answer"),
    });
    if (ok) onDone?.(cell.cell_key);
  };

  const heading = (
    <>
      {tier ? (
        <Pill tone={RISK_TIER_TAG[tier].tone} className="mb-1.5">
          {t(RISK_TIER_TAG[tier].label)}
        </Pill>
      ) : null}
      <span className="block font-semibold">
        {t("Area to check")}
        {distanceM != null && (
          <span className="font-normal text-foreground-secondary">
            {" · "}
            {t("{{distance}} from you", { distance: formatDistance(distanceM) })}
          </span>
        )}
      </span>
      {address ? <span className="block text-sm text-foreground-secondary">{address}</span> : null}
    </>
  );

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-white p-4 shadow-sm",
        selected ? "border-button-accent ring-1 ring-inset ring-button-accent" : "border-[rgba(136,122,71,0.4)]",
      )}
    >
      <div>
        {onShow ? (
          <button
            type="button"
            title={t("View on map")}
            className="w-full cursor-pointer rounded-md text-left underline-offset-4 hover:underline"
            onClick={() => onShow(cell.cell_key)}
          >
            {heading}
          </button>
        ) : (
          heading
        )}
        <div className="mt-1 text-sm">{t("Is there trash here that nobody has reported?")}</div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="brown" size="medium" className="!px-2" onClick={handleTrash} isLoading={pending === "yes"} isDisabled={pending !== null}>
          {t("There is trash")}
        </Button>
        <Button variant="outlined-brown" size="medium" className="!px-2" onClick={handleNoTrash} isLoading={pending === "no"} isDisabled={pending !== null}>
          {t("No trash seen")}
        </Button>
      </div>
    </div>
  );
});

export default RiskPromptCard;
