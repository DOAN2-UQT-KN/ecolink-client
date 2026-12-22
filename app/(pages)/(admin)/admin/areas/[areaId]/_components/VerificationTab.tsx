import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { useCreateVerificationInvitation } from "@/apis/area/createVerificationInvitation";
import { useGetAreaVerification } from "@/apis/area/getAreaVerification";
import type { IArea } from "@/apis/area/models/area";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { AREA_VERIFICATION_BLOCKED_LABELS } from "@/constants/area";
import type { QueryError } from "@/hooks/reactQuery";
import { formattedDate } from "@/utils/formattedDate";

import { InvitationResult, type InvitationSendResult } from "./InvitationResult";

/** Only an answer from the service says nothing was recorded; without one the outcome is unknown. */
function errorKey({ code, status }: QueryError) {
  if (code === "RESIDENT_LOOKUP_UNAVAILABLE") {
    return "Could not check nearby residents. Nothing was sent or recorded. Please try again.";
  }
  if (code === "AREA_INVITE_COOLDOWN") {
    return "Residents were notified about this area less than 7 days ago. Nothing was sent.";
  }
  if (code === "AREA_NO_SPOT_TO_VERIFY") return "There is no spot left to verify in this area. Nothing was sent.";
  if (status && status <= 500) return "Could not send the invitation. Nothing was sent or recorded. Please try again.";
  return "Could not confirm whether the invitation was sent. Check the last invitation below before trying again.";
}

export function VerificationTab({ area }: { area: IArea }) {
  const { t } = useTranslation();
  const areaId = String(area.id);
  const query = useGetAreaVerification(areaId);
  const data = query.data?.data;

  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<InvitationSendResult | null>(null);
  const inviteRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const answered = useRef(false);
  // `isPending` turns true a tick late: a double click would send twice.
  const sending = useRef(false);

  const { mutate, isPending } = useCreateVerificationInvitation({
    queryKey: ["admin-areas", areaId],
    silentError: true,
  });

  const finish = (next: InvitationSendResult) => {
    answered.current = true;
    setResult(next);
    setConfirming(false);
  };

  const send = () => {
    if (sending.current) return;
    sending.current = true;
    mutate(areaId, {
      onSuccess: (response) => finish({ sent: response.data }),
      onError: (error) => finish({ error: t(errorKey(error)) }),
      onSettled: () => {
        sending.current = false;
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Always mounted, so that a screen reader announces what appears in it. */}
      <div ref={resultRef} role="status" tabIndex={-1} className="rounded-md focus-visible:outline-2">
        {result && <InvitationResult result={result} />}
      </div>

      {query.isLoading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-24 w-full bg-muted" />
          <Skeleton className="h-10 w-56 bg-muted" />
        </div>
      ) : query.error || !data ? (
        <div role="alert" className="space-y-3 rounded-md border border-border bg-card p-6 text-center">
          <p className="text-sm font-medium">{t("Could not load verification results.")}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>
            {t("Retry")}
          </Button>
        </div>
      ) : (
        <>
          <section className="space-y-3">
            <h3 className="font-display-4 font-semibold">
              {t("High-risk spots")}: <span className="tabular-nums">{data.high_spot_count}</span>
            </h3>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                [t("Confirmed with trash"), data.has_trash_count, t("Residents' answers or a linked report show there is trash.")],
                [t("Confirmed without trash"), data.no_trash_count, t("Residents' answers show there is no trash.")],
                [t("Disputed"), data.disputed_count, t("Answers disagree. These spots are not invited again.")],
                [
                  t("Not yet confirmed"),
                  data.unanswered_count,
                  t("Still to be checked. An invitation covers these spots."),
                ],
              ].map(([label, value, hint]) => (
                <div key={label} className="rounded-md border border-border bg-card p-4">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
                  <dd className="text-xs text-muted-foreground">{hint}</dd>
                </div>
              ))}
            </dl>

            {data.blocked_reason && (
              <div id="invite-blocked" className="text-sm text-muted-foreground">
                <p>
                  {t(AREA_VERIFICATION_BLOCKED_LABELS[data.blocked_reason], {
                    date: formattedDate(data.next_allowed_at ?? undefined, true),
                  })}
                </p>
                {data.blocked_reason !== "COOLDOWN" && data.next_allowed_at && (
                  <p>
                    {t("A 7-day wait is also running until {{date}}.", {
                      date: formattedDate(data.next_allowed_at, true),
                    })}
                  </p>
                )}
              </div>
            )}
            <Button
              ref={inviteRef}
              type="button"
              // A refetch in progress may be about to block the area.
              disabled={!!data.blocked_reason || isPending || query.isFetching}
              aria-describedby={data.blocked_reason ? "invite-blocked" : undefined}
              onClick={() => {
                answered.current = false;
                setResult(null);
                setConfirming(true);
              }}
            >
              {t("Invite residents to verify")}
            </Button>
          </section>

          <section className="space-y-3">
            <h3 className="font-display-4 font-semibold">{t("Last invitation")}</h3>
            {data.last_invitation ? (
              <div className="rounded-md border border-border bg-card p-4 text-sm">
                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    [t("Date"), formattedDate(data.last_invitation.created_at, true)],
                    [t("Sent by"), data.last_invitation.sent_by_name ?? t("Name unavailable")],
                    [t("Forecast"), data.last_invitation.forecast_version],
                    [t("Spots included"), data.last_invitation.spot_count],
                    [t("Residents notified"), data.last_invitation.notified_count],
                    [t("Residents skipped"), data.last_invitation.skipped_count],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="[overflow-wrap:anywhere]">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t("No invitation has been sent for this area yet.")}</p>
            )}
          </section>
        </>
      )}

      <Dialog open={confirming} onOpenChange={(open) => !open && !sending.current && setConfirming(false)}>
        <DialogContent
          className="max-h-[85vh] overflow-y-auto"
          showCloseButton={false}
          onCloseAutoFocus={(event) => {
            // Without a DialogTrigger, Radix would drop focus on the body.
            event.preventDefault();
            (answered.current ? resultRef : inviteRef).current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("Send this invitation?")}</DialogTitle>
            <DialogDescription>
              {t("Spots to verify in {{area}}: {{count}}.", { area: area.name, count: data?.unanswered_count ?? 0 })}
            </DialogDescription>
          </DialogHeader>
          <p>
            {t(
              "Residents near the area are notified and asked to go near a marked spot to answer. Each resident is notified at most once every 7 days. How many will be notified is not known before sending.",
            )}
          </p>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={isPending} onClick={() => setConfirming(false)}>
              {t("Cancel")}
            </Button>
            <Button type="button" disabled={isPending} onClick={send}>
              {isPending ? t("Sending...") : t("Send")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
