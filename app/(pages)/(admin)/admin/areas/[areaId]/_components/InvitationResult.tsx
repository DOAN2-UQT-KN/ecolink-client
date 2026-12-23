import { useTranslation } from "react-i18next";

import type { ICreateVerificationInvitationResponse } from "@/apis/area/models/area";

export type InvitationSendResult = { sent: ICreateVerificationInvitationResponse["data"] } | { error: string };

/** Why a send failed or reached no one; rendered inside the tab's live region. */
export function InvitationResult({ result }: { result: InvitationSendResult }) {
  const { t } = useTranslation();
  const sent = "sent" in result ? result.sent : null;

  return (
    <div className="space-y-3 rounded-md border border-border bg-card p-4 text-sm">
      {"error" in result && <p className="font-medium text-destructive">{result.error}</p>}
      {/* Only for a send that reached no one; its figures are in "Last invitation". */}
      {sent && (
        <>
          <p className="font-medium">
            {sent.skipped_count > 0
              ? t(
                  "No one was notified: every resident found near the area already received a verification notification in the last 7 days.",
                )
              : t("No one was notified: there is no resident near the area who can receive this notification.")}
          </p>
          <p>{t("The spots are open for the in-app prompt. No 7-day wait starts, so you can invite again.")}</p>
        </>
      )}
    </div>
  );
}
