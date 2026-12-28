import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { useDeleteReport } from "@/apis/incident/deleteReport";
import type { IIncident } from "@/apis/incident/models/incident";
import { Button } from "@/components/client/shared/Button";
import { ConfirmPopover } from "@/components/ui/ConfirmPopover";
import { reportOutcomeOf } from "@/constants/reportVerification";
import { useIsAdmin } from "@/hooks/useIsAdmin";

/** Same rule as the report page: not for rejected reports, one a team already took, or admins. */
export default function WithdrawReportButton({ report }: { report: IIncident }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const isAdmin = useIsAdmin();
  const { mutateAsync: deleteReport, isPending } = useDeleteReport({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-reports"] }),
  });

  if (isAdmin || reportOutcomeOf(report.status) === "rejected" || report.handled_by) return null;

  return (
    <div onClick={(e) => e.stopPropagation()} role="presentation">
      <ConfirmPopover
        theme="light"
        trigger={
          <Button size="small" variant="outlined-brown">
            {t("Withdraw report")}
          </Button>
        }
        title={t("Withdraw this report?")}
        description={t("The report will be removed and cannot be restored.")}
        confirmLabel={t("Withdraw report")}
        confirmPending={isPending}
        onConfirm={() =>
          deleteReport(report.id).then(
            () => true,
            () => false,
          )
        }
      />
    </div>
  );
}
