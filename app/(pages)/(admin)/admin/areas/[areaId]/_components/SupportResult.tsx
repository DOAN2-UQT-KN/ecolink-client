import { useTranslation } from "react-i18next";

import type { ISupportSkipped } from "@/apis/area/models/area";
import { AREA_SUPPORT_SKIP_LABELS } from "@/constants/area";
import { formattedDate } from "@/utils/formattedDate";

export interface SupportSendResult {
  sent: string[];
  skipped: Array<ISupportSkipped & { name: string }>;
  error?: string;
}

/** What one send did; rendered inside the tab's live region. */
export function SupportResult({ result }: { result: SupportSendResult }) {
  const { t } = useTranslation();

  return (
    <div className="space-y-2 rounded-md border border-border bg-card p-4 text-sm">
      {result.error && <p className="font-medium text-destructive">{result.error}</p>}
      {!result.error && !result.sent.length && (
        <p className="font-medium">{t("No support request was sent")}</p>
      )}
      {result.sent.length > 0 && (
        <div>
          <p className="font-medium">{t("Request sent to")}</p>
          <ul className="list-disc pl-5">
            {result.sent.map((name, index) => (
              <li key={index}>{name}</li>
            ))}
          </ul>
        </div>
      )}
      {result.skipped.length > 0 && (
        <div>
          <p className="font-medium">{t("Not sent to")}</p>
          <ul className="list-disc pl-5">
            {result.skipped.map((item) => (
              <li key={item.organization_id}>
                {item.name}:{" "}
                {t(AREA_SUPPORT_SKIP_LABELS[item.reason], {
                  date: formattedDate(item.next_allowed_at ?? undefined, true),
                })}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
