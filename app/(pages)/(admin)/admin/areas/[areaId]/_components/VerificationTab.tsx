import { useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";

import { useCreateVerificationInvitation } from "@/apis/area/createVerificationInvitation";
import { useGetAreaVerification } from "@/apis/area/getAreaVerification";
import type { IArea, IGetAreaVerificationResponse, IVerificationInvitation } from "@/apis/area/models/area";
import { useAdminLayout } from "@/app/(pages)/(admin)/_context/AdminLayoutContext";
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
import { cn } from "@/libs/utils";
import { formattedDate } from "@/utils/formattedDate";
import showMessage, { MessageLevel, MessageType } from "@/utils/showMessage";

import { CheckedPlaces } from "./CheckedPlaces";
import { InfoTooltip } from "./InfoTooltip";
import { InvitationResult, type InvitationSendResult } from "./InvitationResult";

// The light `--ring` is the client brand's olive; admin focus rings are neutral.
const NEUTRAL_RING = "[--ring:var(--primary)]";
const FOOTER_BUTTON = "!h-[45px] cursor-pointer px-4";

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

/** How far the high-risk spots are checked: one bar of the four results, explained by its legend. */
function CheckProgress({ data }: { data: NonNullable<IGetAreaVerificationResponse["data"]> }) {
  const { t } = useTranslation();
  const results = [
    {
      label: t("Trash found"),
      count: data.has_trash_count,
      color: "bg-red-500",
      meaning: t("A resident or a linked report found trash."),
    },
    { label: t("No trash"), count: data.no_trash_count, color: "bg-emerald-500", meaning: t("Enough residents saw no trash.") },
    { label: t("Disputed"), count: data.disputed_count, color: "bg-amber-500", meaning: t("Answers disagree; not invited again.") },
    {
      label: t("Not yet confirmed"),
      count: data.unanswered_count,
      color: "border border-muted-foreground bg-muted",
      // The empty track of the bar.
      track: true,
      meaning: t("No or too few answers yet; the invitation covers these."),
    },
  ];

  return (
    <div className="space-y-3">
      <p className="text-lg font-semibold tabular-nums">
        {t("{{checked}} of {{total}} spots checked", {
          checked: data.has_trash_count + data.no_trash_count + data.disputed_count,
          total: data.high_spot_count,
        })}
      </p>
      <div className="flex h-4 gap-0.5 overflow-hidden rounded-sm" aria-hidden="true">
        {results
          .filter((item) => item.count > 0)
          .map((item) => (
            <div
              key={item.label}
              title={`${item.label}: ${item.count}`}
              className={cn("min-w-1", item.track ? "bg-muted" : item.color)}
              style={{ flex: `${item.count} 1 0%` }}
            />
          ))}
      </div>
      <ul className="grid grid-cols-[auto_auto_auto_1fr] items-baseline gap-x-3 gap-y-2 text-sm">
        {results.map((item) => (
          <li key={item.label} className="col-span-4 grid grid-cols-subgrid items-baseline">
            <span className={cn("size-2.5 rounded-[2px]", item.color)} aria-hidden="true" />
            <span className="font-medium">{item.label}</span>
            <span className="text-right font-semibold tabular-nums">{item.count}</span>
            <span className="col-span-3 col-start-2 text-muted-foreground sm:col-span-1 sm:col-start-auto">
              {item.meaning}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A record for reference, kept visually quieter than the progress above it. */
function LastInvitation({ invitation }: { invitation: IVerificationInvitation }) {
  const { t } = useTranslation();
  const fields = [
    { label: t("Date"), value: formattedDate(invitation.created_at, true) },
    { label: t("Sent by"), value: invitation.sent_by_name ?? t("Name unavailable") },
    { label: t("Spots included"), value: invitation.spot_count },
    {
      label: t("Residents notified"),
      value: invitation.notified_count,
      info: t('"Notified" means accepted for delivery, not read.'),
    },
    {
      label: t("Residents skipped"),
      value: invitation.skipped_count,
      info: t(
        "Skipped residents already received a verification notification in the last 7 days. They still see the prompt in the app when they are near a spot.",
      ),
    },
  ];

  return (
    <section className="space-y-2 rounded-[10px] border border-border px-4 py-3 text-sm">
      <h3 className="font-semibold text-muted-foreground">{t("Last invitation")}</h3>
      <dl className="grid grid-cols-2 gap-x-8 gap-y-2 sm:flex sm:flex-wrap">
        {fields.map((field) => (
          <div key={field.label}>
            <dt className="flex min-h-6 items-center gap-1 text-xs text-muted-foreground">
              {field.label}
              {field.info && <InfoTooltip label={field.label} text={field.info} />}
            </dt>
            <dd className="tabular-nums [overflow-wrap:anywhere]">{field.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function VerificationTab({ area }: { area: IArea }) {
  const { t } = useTranslation();
  const isDark = useAdminLayout().theme === "dark";
  const areaId = String(area.id);
  const query = useGetAreaVerification(areaId);
  const data = query.data?.data;

  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<InvitationSendResult | null>(null);
  const inviteRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const lastRef = useRef<HTMLDivElement>(null);
  // The button is disabled after a send, so focus goes to what tells the outcome.
  const focusAfterClose = useRef<RefObject<HTMLElement | null>>(inviteRef);
  // `isPending` turns true a tick late: a double click would send twice.
  const sending = useRef(false);

  const { mutate, isPending } = useCreateVerificationInvitation({
    queryKey: ["admin-areas", areaId],
    silentError: true,
  });

  const finish = (next: InvitationSendResult) => {
    const notified = "sent" in next ? (next.sent?.notified_count ?? 0) : 0;
    if (notified) {
      showMessage({
        type: MessageType.Toast,
        level: MessageLevel.Success,
        title: t("Invitation sent to {{count}} residents", { count: notified }),
      });
    }
    focusAfterClose.current = notified ? lastRef : resultRef;
    // Only what needs explaining stays on the page.
    setResult(notified ? null : next);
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
    <div className={cn("space-y-6", NEUTRAL_RING)}>
      {/* Always mounted, so that a screen reader announces what appears in it; empty, it takes no space. */}
      <div ref={resultRef} role="status" tabIndex={-1} className="rounded-md empty:!mb-0 focus-visible:outline-2">
        {result && <InvitationResult result={result} />}
      </div>

      {query.isLoading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-64 w-full bg-muted" />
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
          <section className="space-y-3 rounded-[10px] border border-border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1 basis-64 space-y-1">
                <h3 className="font-display-4 font-semibold">{t("On-site checks of high-risk spots")}</h3>
                <p className="text-sm text-muted-foreground">
                  {t("AI forecasts that these spots are likely to have trash. Residents' answers show whether it is really there.")}
                </p>
              </div>
              <div className="flex max-w-xs flex-col items-start gap-1 sm:items-end sm:text-right">
                <Button
                  ref={inviteRef}
                  type="button"
                  size="lg"
                  className="cursor-pointer px-4"
                  // A refetch in progress may be about to block the area.
                  disabled={!!data.blocked_reason || isPending || query.isFetching}
                  aria-describedby={data.blocked_reason ? "invite-blocked" : undefined}
                  onClick={() => {
                    focusAfterClose.current = inviteRef;
                    setResult(null);
                    setConfirming(true);
                  }}
                >
                  {t("Invite residents to verify")}
                </Button>
                {data.blocked_reason && (
                  <div id="invite-blocked" className="text-sm text-muted-foreground">
                    {/* With no high-risk spot at all, "none left to verify" would mislead. */}
                    <p>
                      {data.blocked_reason === "NO_SPOT_LEFT" && data.high_spot_count === 0
                        ? t("The forecast has no high-risk spot in this area.")
                        : t(AREA_VERIFICATION_BLOCKED_LABELS[data.blocked_reason], {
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
              </div>
            </div>

            {data.high_spot_count > 0 && <CheckProgress data={data} />}
          </section>

          {/* Takes focus after a send that reached residents: it shows what was sent. */}
          <div ref={lastRef} tabIndex={-1} className="rounded-md focus-visible:outline-2">
            {data.last_invitation ? (
              <LastInvitation invitation={data.last_invitation} />
            ) : (
              <p className="text-sm text-muted-foreground">{t("No invitation has been sent for this area yet.")}</p>
            )}
          </div>
        </>
      )}

      <CheckedPlaces areaId={areaId} currentVersion={data?.forecast_version} />

      <Dialog open={confirming} onOpenChange={(open) => !open && !sending.current && setConfirming(false)}>
        <DialogContent
          // The dialog is portalled outside the admin theme wrapper, so it carries the theme itself.
          className={cn(
            "flex max-h-[90dvh] max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg",
            NEUTRAL_RING,
            isDark ? "dark bg-zinc-900 text-zinc-100" : "bg-zinc-50 text-zinc-900",
          )}
          showCloseButton={false}
          onCloseAutoFocus={(event) => {
            // Without a DialogTrigger, Radix would drop focus on the body.
            event.preventDefault();
            focusAfterClose.current.current?.focus();
          }}
        >
          <DialogHeader className="shrink-0 border-b px-6 py-4">
            <DialogTitle className="text-left text-lg font-semibold">{t("Send this invitation?")}</DialogTitle>
            <DialogDescription className="text-left [overflow-wrap:anywhere]">
              {t("Spots to verify in {{area}}: {{count}}.", { area: area.name, count: data?.unanswered_count ?? 0 })}
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 space-y-4 overflow-y-auto px-6 py-4">
            <p>
              {t(
                "Residents near the area are notified and asked to go near a marked spot to answer. Each resident is notified at most once every 7 days. How many will be notified is not known before sending.",
              )}
            </p>
          </div>
          <DialogFooter className="shrink-0 gap-2 border-t px-6 py-4 sm:gap-3">
            <Button
              type="button"
              variant="outline"
              className={FOOTER_BUTTON}
              disabled={isPending}
              onClick={() => setConfirming(false)}
            >
              {t("Cancel")}
            </Button>
            <Button type="button" className={FOOTER_BUTTON} disabled={isPending} onClick={send}>
              {isPending ? t("Sending...") : t("Send")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
