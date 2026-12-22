import { useTranslation } from "react-i18next";

import type { ICreateVerificationInvitationResponse } from "@/apis/area/models/area";

export type InvitationSendResult = { sent: ICreateVerificationInvitationResponse["data"] } | { error: string };

/** What one invitation did; rendered inside the tab's live region. */
export function InvitationResult({ result }: { result: InvitationSendResult }) {
  const { t } = useTranslation();
  const sent = "sent" in result ? result.sent : null;

  return (
    <div className="space-y-3 rounded-md border border-border bg-card p-4 text-sm">
      {"error" in result && <p className="font-medium text-destructive">{result.error}</p>}
      {sent && (
        <>
          <p className="font-medium">{t("Invitation recorded")}</p>
          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              [t("Spots included"), sent.spot_count],
              [t("Residents notified"), sent.notified_count],
              [t("Residents skipped"), sent.skipped_count],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {sent.notified_count > 0 ? (
            <>
              <p>
                {t('Residents near the area were notified. "Notified" means accepted for delivery, not read.')}
              </p>
              {sent.skipped_count > 0 && (
                <p>
                  {t(
                    "Skipped residents already received a verification notification in the last 7 days. They still see the prompt in the app when they are near a spot.",
                  )}
                </p>
              )}
            </>
          ) : (
            <>
              <p>
                {sent.skipped_count > 0
                  ? t(
                      "No one was notified: every resident found near the area already received a verification notification in the last 7 days.",
                    )
                  : t(
                      "No one was notified: there is no resident near the area who can receive this notification.",
                    )}
              </p>
              <p>{t("The spots are open for the in-app prompt. No 7-day wait starts, so you can invite again.")}</p>
            </>
          )}
        </>
      )}
    </div>
  );
}
