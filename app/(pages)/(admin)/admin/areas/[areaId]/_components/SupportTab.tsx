import { useEffect, useRef, useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

import { useCreateSupportRequest } from "@/apis/area/createSupportRequest";
import { useGetAreaOrganizations } from "@/apis/area/getAreaOrganizations";
import type { IArea, ISupportNotSentError, ISupportSkipped } from "@/apis/area/models/area";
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
import { Field, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { apiErrorMessage } from "@/constants/apiErrorMessages";
import { cn } from "@/libs/utils";
import showMessage, { MessageLevel, MessageType } from "@/utils/showMessage";
import { fieldErrorsFromApi } from "@/utils/validationErrors";

import {
  canBeAsked,
  stillSelected,
  SUPPORT_NOTE_MAX,
  SUPPORT_SEND_MAX,
  toSupportRequest,
  type SupportFormValues,
} from "../_services/support-request.service";
import { InfoTooltip } from "./InfoTooltip";
import { OrganizationCell } from "./OrganizationCell";
import { OrganizationTable } from "./OrganizationTable";
import { SupportHistory } from "./SupportHistory";
import { SupportResult, type SupportSendResult } from "./SupportResult";
import { usePageParams } from "./usePageParams";

// Passed to reset(): without values it calls form.reset(), and the Radix checkboxes then re-run validation.
const EMPTY_FORM: SupportFormValues = { organizations: [], note: "" };

// The light `--ring` is the client brand's olive; admin focus rings are neutral.
const NEUTRAL_RING = "[--ring:var(--primary)]";
const FOOTER_BUTTON = "!h-[45px] cursor-pointer px-4";

export function SupportTab({ area }: { area: IArea }) {
  const { t } = useTranslation();
  const isDark = useAdminLayout().theme === "dark";
  const areaId = String(area.id);
  const paging = usePageParams();
  const list = useGetAreaOrganizations(
    areaId,
    { page: paging.page, limit: paging.limit },
    { placeholderData: keepPreviousData },
  );
  const organizations = list.data?.data?.items ?? [];
  const total = list.data?.data?.total ?? 0;
  // Only the shown page is known: with more pages, another one may hold a selectable organization.
  const noneSelectable =
    !total || ((list.data?.data?.total_pages ?? 1) <= 1 && !organizations.some(canBeAsked));

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    clearErrors,
    formState: { errors },
  } = useForm<SupportFormValues>({ defaultValues: EMPTY_FORM });
  const selected = useWatch({ control, name: "organizations" });
  // Counted as the validation and the server do: trimmed code points.
  const noteLength = [...useWatch({ control, name: "note" }).trim()].length;

  const chosen = stillSelected(selected, organizations);
  const tooMany = chosen.length > SUPPORT_SEND_MAX;

  const [selecting, setSelecting] = useState(false);
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<SupportSendResult | null>(null);
  /** A known failure, shown inside the dialog. */
  const [failure, setFailure] = useState<string | null>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const sendRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const answered = useRef(false);
  // `isPending` turns true a tick late: a double click would send twice.
  const sending = useRef(false);
  // The buttons swap places when the mode changes, which would drop focus on the body.
  const moveFocus = useRef(false);
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (selecting ? cancelRef : startRef).current?.focus();
  }, [selecting]);
  // The refetch after a send can disable "Support" while it holds focus.
  useEffect(() => {
    if (noneSelectable && answered.current && document.activeElement === startRef.current) headingRef.current?.focus();
  }, [noneSelectable]);

  const { mutate, isPending } = useCreateSupportRequest({
    // Any answer, a 409 included, changes who can still be asked.
    queryKey: ["admin-areas", areaId],
    silentError: true,
  });

  const changeMode = (next: boolean) => {
    moveFocus.current = true;
    reset(EMPTY_FORM);
    setResult(null);
    setSelecting(next);
  };

  const openDialog = () => {
    answered.current = false;
    setFailure(null);
    setResult(null);
    clearErrors();
    setOpen(true);
  };

  /** Closes the dialog on an answer. The card only stays for what needs reading: skips and an unknown outcome. */
  const finish = (next: SupportSendResult) => {
    answered.current = true;
    if (next.sent.length) {
      showMessage({
        type: MessageType.Toast,
        level: MessageLevel.Success,
        title: t("Support request sent to {{count}} organizations", { count: next.sent.length }),
      });
    }
    setResult(next.skipped.length || next.error ? next : null);
    setOpen(false);
  };

  const done = (next: SupportSendResult) => {
    reset(EMPTY_FORM);
    setSelecting(false);
    finish(next);
  };

  const send = handleSubmit((values) => {
    if (sending.current) return;
    sending.current = true;
    setFailure(null);
    const request = toSupportRequest(areaId, values, organizations);
    const names = Object.fromEntries(values.organizations.map((item) => [item.id, item.name]));
    const named = (skipped: ISupportSkipped[] = []) =>
      skipped.map((item) => ({ ...item, name: names[item.organization_id] ?? item.organization_id }));

    mutate(request, {
      onSettled: () => {
        sending.current = false;
      },
      onSuccess: ({ data }) =>
        done({ sent: data.sent.map((item) => item.organization_name), skipped: named(data.skipped) }),
      onError: (error: ISupportNotSentError) => {
        if (error.code === "AREA_SUPPORT_NOT_SENT") {
          done({ sent: [], skipped: named(error.skipped) });
          return;
        }
        for (const item of fieldErrorsFromApi(error)) {
          setError(item.field.startsWith("note") ? "note" : "organizations", { message: item.message });
        }
        // Without an answer from the service the request may have been committed; `onSettled` refetches the history.
        const unknown = !error.status || error.status > 500;
        const message =
          apiErrorMessage(error, t) ??
          (unknown
            ? t("Could not confirm whether the request was sent. Check past support requests below before trying again.")
            : t("Could not send the support request."));
        // The unknown outcome goes to the page, next to the past requests it asks to check.
        if (unknown) finish({ sent: [], skipped: [], error: message });
        else setFailure(message);
      },
    });
  });

  return (
    <div className={cn("space-y-6", NEUTRAL_RING)}>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 ref={headingRef} tabIndex={-1} className="rounded-sm font-display-4 font-semibold focus-visible:outline-2">
            {t("Area organizations")}
          </h3>
          {selecting ? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <span role="status" className="text-sm text-muted-foreground tabular-nums">
                {t("{{count}} selected", { count: chosen.length })}
              </span>
              <Button
                ref={cancelRef}
                type="button"
                variant="outline"
                size="lg"
                className="cursor-pointer px-4"
                onClick={() => changeMode(false)}
              >
                {t("Cancel")}
              </Button>
              <Button
                ref={sendRef}
                type="button"
                size="lg"
                className="cursor-pointer px-4"
                disabled={!chosen.length || tooMany}
                onClick={openDialog}
              >
                {t("Send support")}
              </Button>
            </div>
          ) : (
            <Button
              ref={startRef}
              type="button"
              size="lg"
              className="cursor-pointer px-4"
              disabled={noneSelectable}
              onClick={() => changeMode(true)}
            >
              {t("Support")}
            </Button>
          )}
        </div>
        {tooMany && (
          <p role="alert" className="text-sm text-destructive">
            {t("Select at most 100 organizations")}
          </p>
        )}

        {/* Always mounted, so that a screen reader announces what appears in it. */}
        <div ref={resultRef} role="status" tabIndex={-1} className="rounded-md focus-visible:outline-2">
          {result && <SupportResult result={result} />}
        </div>

        <Controller
          name="organizations"
          control={control}
          rules={{
            validate: (value) => {
              const { length } = stillSelected(value, organizations);
              if (!length) return t("Select at least one organization");
              return length <= SUPPORT_SEND_MAX || t("Select at most 100 organizations");
            },
          }}
          render={({ field }) => (
            <OrganizationTable
              field={field}
              list={list}
              paging={paging}
              selecting={selecting}
              disabled={isPending}
            />
          )}
        />
      </section>

      <SupportHistory areaId={areaId} />

      <Dialog open={open} onOpenChange={(next) => !next && !sending.current && setOpen(false)}>
        <DialogContent
          // The dialog is portalled outside the admin theme wrapper, so it carries the theme itself.
          className={cn(
            "flex max-h-[90dvh] max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg",
            NEUTRAL_RING,
            isDark ? "dark bg-zinc-900 text-zinc-100" : "bg-zinc-50 text-zinc-900",
          )}
          showCloseButton={false}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            setFocus("note");
          }}
          onCloseAutoFocus={(event) => {
            // Without a DialogTrigger, Radix would drop focus on the body.
            event.preventDefault();
            const start = startRef.current?.disabled ? headingRef : startRef;
            (answered.current ? (result ? resultRef : start) : sendRef).current?.focus();
          }}
        >
          <DialogHeader className="shrink-0 border-b px-6 py-4">
            <div className="flex items-center gap-1">
              <DialogTitle className="text-left text-lg font-semibold">{t("Send support request")}</DialogTitle>
              <InfoTooltip
                label={t("About support requests")}
                text={t("A support request is a one-way notification: organizations cannot reply, accept or decline.")}
              />
            </div>
            <DialogDescription className="sr-only">
              {t("A support request is a one-way notification: organizations cannot reply, accept or decline.")}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={send} noValidate className="flex min-h-0 flex-col [overflow-wrap:anywhere]">
            <div className="min-h-0 space-y-4 overflow-y-auto px-6 py-4">
              <dl className="flex gap-4">
                <dt className="text-muted-foreground">{t("Area")}</dt>
                <dd className="font-medium">{area.name}</dd>
              </dl>

              <div className="overflow-hidden rounded-md border border-border">
                <p id="support-recipients" className="border-b border-border bg-muted px-3 py-2 text-xs font-medium">
                  {t("Recipients: {{count}}", { count: chosen.length })}
                </p>
                <ul
                  tabIndex={0}
                  aria-labelledby="support-recipients"
                  className="max-h-36 divide-y divide-border overflow-y-auto focus-visible:-outline-offset-2 focus-visible:outline-2"
                >
                  {chosen.map((item) => (
                    <li key={item.id} className="px-3 py-2">
                      <OrganizationCell name={item.name} logoUrl={item.logo_url} email={item.contact_email} />
                    </li>
                  ))}
                </ul>
              </div>
              {errors.organizations && (
                <p role="alert" className="text-destructive">
                  {errors.organizations.message}
                </p>
              )}

              <Field>
                <FieldLabel htmlFor="support-note">
                  {t("Description")}
                </FieldLabel>
                <Textarea
                  id="support-note"
                  rows={4}
                  // Not `disabled`, which would drop focus while sending.
                  readOnly={isPending}
                  className={cn(
                    "max-h-40 min-h-24 !border focus-visible:!border-muted-foreground focus-visible:ring-1 focus-visible:ring-muted-foreground aria-invalid:!border-destructive aria-invalid:focus-visible:ring-destructive",
                    isDark ? "!border-zinc-700" : "!border-zinc-300",
                  )}
                  aria-invalid={!!errors.note}
                  aria-describedby={errors.note ? "support-note-count support-note-error" : "support-note-count"}
                  {...register("note", {
                    // Code points, as the server counts: an emoji is one.
                    validate: (value) =>
                      [...value.trim()].length <= SUPPORT_NOTE_MAX || t("The description can be at most 500 characters"),
                  })}
                />
                <p
                  id="support-note-count"
                  className={cn(
                    "text-right text-xs tabular-nums",
                    noteLength > SUPPORT_NOTE_MAX ? "font-medium text-destructive" : "text-muted-foreground",
                  )}
                >
                  {noteLength}/{SUPPORT_NOTE_MAX}
                </p>
                {errors.note && (
                  <p id="support-note-error" role="alert" className="text-sm text-destructive">
                    {errors.note.message}
                  </p>
                )}
              </Field>
              {failure && (
                <p role="alert" className="font-medium text-destructive">
                  {failure}
                </p>
              )}
            </div>
            <DialogFooter className="shrink-0 gap-2 border-t px-6 py-4 sm:gap-3">
              <Button
                type="button"
                variant="outline"
                className={FOOTER_BUTTON}
                disabled={isPending}
                onClick={() => setOpen(false)}
              >
                {t("Cancel")}
              </Button>
              {/* Not `disabled` while sending, which would drop focus; `send` ignores a second press. */}
              <Button
                type="submit"
                className={cn(FOOTER_BUTTON, "aria-disabled:opacity-50")}
                disabled={!chosen.length || tooMany}
                aria-disabled={isPending}
              >
                {isPending ? t("Sending...") : t("Send")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
