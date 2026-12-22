import { memo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";

import { useVoteRiskSite } from "@/apis/risk-site/voteRiskSite";
import type { RiskVerdict } from "@/apis/risk-site/models/riskSite";
import { Button } from "@/components/client/shared/Button";
import { getAddressFromLatLng, type LatLng } from "@/libs/geocoding";
import { queryClient } from "@/libs/queryClient";
import { useRouter } from "@/libs/router";
import useAuthStore from "@/stores/useAuthStore";
import showMessage, { MessageLevel, MessageType } from "@/utils/showMessage";

const SNOOZE_KEY = "risk-prompt-snoozed";
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

function readSnoozed(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(SNOOZE_KEY) ?? "{}") as Record<string, number>;
  } catch {
    return {};
  }
}

/** "Để sau" hides a cell on this device for 7 days; nothing is sent to the server. */
export function isRiskPromptSnoozed(cellKey: string): boolean {
  const until = readSnoozed()[cellKey];
  return until !== undefined && until > Date.now();
}

function snooze(cellKey: string) {
  const now = Date.now();
  const kept = Object.fromEntries(Object.entries(readSnoozed()).filter(([, until]) => until > now));
  localStorage.setItem(SNOOZE_KEY, JSON.stringify({ ...kept, [cellKey]: now + SNOOZE_MS }));
}

export function formatDistance(m: number): string {
  return m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1)} km`;
}

export type RiskPromptCell = {
  cell_key: string;
  version: string;
  latitude: number;
  longitude: number;
};

/** Address of a cell's centre; the API only sends coordinates. */
export function useCellAddress(cell: Pick<RiskPromptCell, "latitude" | "longitude">): string | undefined {
  const { data } = useQuery({
    queryKey: ["reverse-geocode", cell.latitude.toFixed(5), cell.longitude.toFixed(5)],
    queryFn: () => getAddressFromLatLng(cell.latitude, cell.longitude),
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
  /**
   * The map only draws high-risk cells, so it may say so. Prompts near the user include sampled
   * medium/low cells and must all look the same, so they use a neutral title.
   */
  highRisk?: boolean;
  /** Called once the user answered "none" or chose "later": the caller hides the card. */
  onDone?: (cellKey: string) => void;
};

/**
 * "Khu vực cần kiểm tra · cách bạn X m" with [Có rác] [Không thấy rác] [Để sau]. "Có rác" records the
 * answer and opens the normal report form at the cell: the report is never created from the forecast.
 */
export const RiskPromptCard = memo(function RiskPromptCard({
  cell,
  distanceM,
  observer,
  highRisk = false,
  onDone,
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

  const handleLater = () => {
    snooze(cell.cell_key);
    onDone?.(cell.cell_key);
  };

  const title = highRisk ? t("High-risk area") : t("Area to check");

  return (
    <div className="flex flex-col gap-3 rounded-[10px] border border-border bg-card p-4">
      <div>
        <div className="font-semibold">
          {title}
          {distanceM != null && (
            <span className="font-normal text-foreground-secondary">
              {" · "}
              {t("{{distance}} from you", { distance: formatDistance(distanceM) })}
            </span>
          )}
        </div>
        {address ? (
          <div className="text-sm text-foreground-secondary">{address}</div>
        ) : null}
        <div className="mt-1 text-sm">{t("Is there trash here that nobody has reported?")}</div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="brown" size="small" onClick={handleTrash} isLoading={pending === "yes"} isDisabled={pending !== null}>
          {t("There is trash")}
        </Button>
        <Button variant="outlined-green" size="small" onClick={handleNoTrash} isLoading={pending === "no"} isDisabled={pending !== null}>
          {t("No trash seen")}
        </Button>
        <Button variant="outlined-brown" size="small" onClick={handleLater} isDisabled={pending !== null}>
          {t("Later")}
        </Button>
      </div>
    </div>
  );
});

export default RiskPromptCard;
