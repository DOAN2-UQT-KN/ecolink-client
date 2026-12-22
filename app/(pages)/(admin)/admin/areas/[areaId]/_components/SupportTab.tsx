import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

import { useCreateSupportRequest } from "@/apis/area/createSupportRequest";
import { useGetAreaOrganizations } from "@/apis/area/getAreaOrganizations";
import type {
  IArea,
  ICreateSupportRequestRequest,
  ISupportNotSentError,
  ISupportSkipped,
} from "@/apis/area/models/area";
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
import { fieldErrorsFromApi } from "@/utils/validationErrors";

import {
  canBeAsked,
  SUPPORT_NOTE_MAX,
  toSupportRequest,
  type SupportFormValues,
} from "../_services/support-request.service";
import { OrganizationTable } from "./OrganizationTable";
import { SupportHistory } from "./SupportHistory";
import { SupportResult, type SupportSendResult } from "./SupportResult";

interface Pending {
  request: ICreateSupportRequestRequest;
  /** Names of the chosen organizations; a refetch may drop them from the list. */
  names: Record<string, string>;
}

// Passed to reset(): without values it calls form.reset(), and the Radix checkboxes then re-run validation.
const EMPTY_FORM: SupportFormValues = { organization_ids: [], note: "" };

export function SupportTab({ area }: { area: IArea }) {
  const { t } = useTranslation();
  const areaId = String(area.id);
  const list = useGetAreaOrganizations(areaId);
  const organizations = list.data?.data?.items ?? [];
  const firstSelectable = organizations.find(canBeAsked)?.id;

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<SupportFormValues>({ defaultValues: EMPTY_FORM });

  const [pending, setPending] = useState<Pending | null>(null);
  const [result, setResult] = useState<SupportSendResult | null>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const answered = useRef(false);
  // `isPending` turns true a tick late: a double click would send twice.
  const sending = useRef(false);

  const { mutate, isPending } = useCreateSupportRequest({
    // Any answer, a 409 included, changes who can still be asked.
    queryKey: ["admin-areas", areaId],
    silentError: true,
  });

  const openConfirm = handleSubmit((values) => {
    const request = toSupportRequest(areaId, values, organizations);
    const names = Object.fromEntries(
      organizations.filter((item) => request.organization_ids.includes(item.id)).map((item) => [item.id, item.name]),
    );
    answered.current = false;
    setResult(null);
    setPending({ request, names });
  });

  const finish = (next: SupportSendResult) => {
    answered.current = true;
    setResult(next);
    setPending(null);
  };

  const send = () => {
    if (!pending || sending.current) return;
    sending.current = true;
    const { request, names } = pending;
    const named = (skipped: ISupportSkipped[] = []) =>
      skipped.map((item) => ({ ...item, name: names[item.organization_id] ?? item.organization_id }));

    mutate(request, {
      onSettled: () => {
        sending.current = false;
      },
      onSuccess: ({ data }) => {
        reset(EMPTY_FORM);
        finish({ sent: data.sent.map((item) => item.organization_name), skipped: named(data.skipped) });
      },
      onError: (error: ISupportNotSentError) => {
        if (error.code === "AREA_SUPPORT_NOT_SENT") {
          reset(EMPTY_FORM);
          finish({ sent: [], skipped: named(error.skipped) });
          return;
        }
        const fields = fieldErrorsFromApi(error);
        for (const item of fields) {
          setError(item.field.startsWith("note") ? "note" : "organization_ids", { message: item.message });
        }
        // Without an answer from the service the request may have been committed; `onSettled` refetches the history.
        const unknown = !error.status || error.status > 500;
        finish({
          sent: [],
          skipped: [],
          error:
            apiErrorMessage(error, t) ??
            (unknown
              ? t("Could not confirm whether the request was sent. Check past support requests below before trying again.")
              : t("Could not send the support request.")),
        });
      },
    });
  };

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="font-display-4 font-semibold">{t("Organizations near this area")}</h3>
        <p className="text-sm text-muted-foreground">
          {area.approved_report_count > 0
            ? t("Approved reports waiting for cleanup: {{count}}. The notification states this number.", {
                count: area.approved_report_count,
              })
            : t("No approved reports are waiting for cleanup in this area. The notification will say so.")}
        </p>

        {/* Always mounted, so that a screen reader announces what appears in it. */}
        <div ref={resultRef} role="status" tabIndex={-1} className="rounded-md focus-visible:outline-2">
          {result && <SupportResult result={result} />}
        </div>

        <form onSubmit={openConfirm} noValidate className="space-y-3">
          <Controller
            name="organization_ids"
            control={control}
            rules={{
              validate: (ids) =>
                organizations.some((item) => canBeAsked(item) && ids.includes(item.id)) ||
                t("Select at least one organization"),
            }}
            render={({ field }) => <OrganizationTable field={field} list={list} disabled={isPending} />}
          />
          {errors.organization_ids && (
            <p role="alert" className="text-sm text-destructive">
              {errors.organization_ids.message}
            </p>
          )}

          {organizations.length > 0 && (
            <>
              <Field>
                <FieldLabel htmlFor="support-note">{t("Request note")}</FieldLabel>
                <Textarea
                  id="support-note"
                  rows={3}
                  disabled={isPending}
                  aria-invalid={!!errors.note}
                  aria-describedby={errors.note ? "support-note-error" : undefined}
                  {...register("note", {
                    validate: (value) =>
                      value.trim().length <= SUPPORT_NOTE_MAX || t("The note can be at most 500 characters"),
                  })}
                />
                {errors.note && (
                  <p id="support-note-error" role="alert" className="text-sm text-destructive">
                    {errors.note.message}
                  </p>
                )}
              </Field>
              <Button ref={submitRef} type="submit" disabled={!firstSelectable || isPending}>
                {t("Send support request")}
              </Button>
            </>
          )}
        </form>
      </section>

      <SupportHistory areaId={areaId} />

      <Dialog open={!!pending} onOpenChange={(open) => !open && !sending.current && setPending(null)}>
        <DialogContent
          className="max-h-[85vh] overflow-y-auto"
          showCloseButton={false}
          onCloseAutoFocus={(event) => {
            // Without a DialogTrigger, Radix would drop focus on the body.
            event.preventDefault();
            (answered.current ? resultRef : submitRef).current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("Send this support request?")}</DialogTitle>
            <DialogDescription>
              {t("A support request is a one-way notification: organizations cannot reply, accept or decline.")}
            </DialogDescription>
          </DialogHeader>
          {pending && (
            <div className="space-y-3 [overflow-wrap:anywhere]">
              <p>{t("The owners of these organizations will be notified about {{area}}:", { area: area.name })}</p>
              <ul className="list-disc pl-5">
                {pending.request.organization_ids.map((id) => (
                  <li key={id}>{pending.names[id]}</li>
                ))}
              </ul>
              <p className="font-medium">
                {t("Organizations to be notified: {{count}}", { count: pending.request.organization_ids.length })}
              </p>
              <div>
                <p className="text-muted-foreground">{t("Request note")}</p>
                <p className="whitespace-pre-wrap">{pending.request.note ?? t("No note")}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={isPending} onClick={() => setPending(null)}>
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
