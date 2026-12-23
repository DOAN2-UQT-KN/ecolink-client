import { memo } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { TbLock } from "react-icons/tb";

import { Button } from "@/components/client/shared/Button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/libs/utils";
import { hhmm } from "@/utils/campaignLabels";
import { stepCardClassName } from "@/components/client/shared/ApplicationPageLayout";
import { useApplication } from "../_hooks/useApplication";
import { formatCountdown, useCountdown } from "../_hooks/useCountdown";
import { OtpInput } from "./OtpInput";

const inputClassName =
  "border-1 border-[rgba(136,122,71,0.5)] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-[rgba(136,122,71,0.5)]/50";

/**
 * The form needs no account, so proving control of the contact mailbox is the only thing
 * standing between it and spam. Everything after this step is authorised by the token this
 * exchange returns.
 */
export const StepEmail = memo(function StepEmail() {
  const { t } = useTranslation();
  const {
    form,
    otpRequest,
    isEmailLocked,
    changeEmail,
    requestOtp,
    verifyOtp,
    isRequestingOtp,
    isVerifyingOtp,
  } = useApplication();
  const {
    register,
    control,
    formState: { errors },
  } = form;

  const canEnterCode = Boolean(otpRequest?.canEnterCode);
  const expiresAt = otpRequest?.expiresAt ?? null;
  const nextAllowedAt = otpRequest?.nextAllowedAt ?? null;
  const secondsLeft = useCountdown(expiresAt);
  const isLimited = useCountdown(nextAllowedAt) > 0;

  const outcomeText = () => {
    if (!otpRequest) return "";
    const { status, email } = otpRequest;
    if (status === "sent") {
      return t(
        "We sent a 6-digit code to {{email}}. Check your spam folder too. If you asked more than once, only the newest code works.",
        { email },
      );
    }
    if (status === "unknown") {
      return t(
        "The email to {{email}} may have been sent. Check your spam folder too. If a code arrives, use the newest one you receive. Otherwise, request a new code.",
        { email },
      );
    }
    if (status === "limited" && nextAllowedAt) {
      // Rounded up, so the button already works at the minute shown.
      const minute = Math.ceil(nextAllowedAt.getTime() / 60_000) * 60_000;
      return t(
        "You have requested too many codes. You can request another one from {{time}}. If you already received a code that has not expired, enter it here.",
        { time: hhmm(new Date(minute).toISOString()) },
      );
    }
    const notSent = t("The email to {{email}} was not sent. Please try again.", {
      email,
    });
    return secondsLeft > 0
      ? `${notSent} ${t("The code you received earlier still works until it expires.")}`
      : notSent;
  };

  const isSent = otpRequest?.status === "sent";
  const outcome = otpRequest && (
    <p
      key={otpRequest.answeredAt}
      role={isSent ? undefined : "alert"}
      className={cn(
        "text-sm wrap-anywhere",
        isSent
          ? "text-foreground-tertiary"
          : "rounded-[10px] border border-destructive/50 bg-destructive/5 px-4 py-3 text-left",
      )}
    >
      {outcomeText()}
    </p>
  );

  return (
    <div className="flex flex-col gap-[30px] lg:flex-row">
      {/* Mounted from the start: screen readers skip a status that appears with its text. */}
      <p role="status" className="sr-only">
        {isRequestingOtp ? t("Sending...") : isSent && outcomeText()}
      </p>

      {/* Card 1 — the address to prove */}
      <div className={cn(stepCardClassName, "flex flex-1 flex-col gap-6")}>
        <div className="flex flex-col gap-1">
          <h2 className="font-display-5 font-semibold !text-button-accent">
            {t("Verify your email")}
          </h2>
          <p className="text-sm text-foreground-tertiary">
            {t(
              "Use your own email: you will be one of the organization's owners. We save your draft and send a tracking link here, so you can come back later.",
            )}
          </p>
        </div>

        <Field>
          <FieldLabel className="text-foreground-tertiary font-display-3">
            {t("Your email")} <span className="text-destructive">*</span>
          </FieldLabel>
          <div className="relative">
            <Input
              type="email"
              autoComplete="email"
              disabled={canEnterCode || isEmailLocked || isRequestingOtp}
              {...register("email", {
                required: t("Email is required"),
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: t("Invalid email address"),
                },
              })}
              placeholder={t("contact@example.com")}
              aria-invalid={!!errors.email}
              className={cn(inputClassName, isEmailLocked && "pr-10")}
            />
            {isEmailLocked && (
              <TbLock className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-foreground-tertiary" />
            )}
          </div>
          <FieldError errors={[errors.email]} />
        </Field>

        {!canEnterCode && outcome}

        <div className="mt-auto flex flex-wrap items-center justify-end gap-3">
          {canEnterCode && !isEmailLocked && (
            <button
              type="button"
              onClick={changeEmail}
              disabled={isRequestingOtp}
              className="text-sm text-button-accent underline-offset-4 hover:underline disabled:opacity-50"
            >
              {t("Change email")}
            </button>
          )}
          {!canEnterCode && (
            <Button
              variant="brown"
              onClick={requestOtp}
              isDisabled={isRequestingOtp}
            >
              {isRequestingOtp ? t("Sending...") : t("Send code")}
            </Button>
          )}
        </div>
      </div>

      {/* Card 2 — the code from the inbox; only once one may exist */}
      {canEnterCode && (
        <div
          className={cn(
            stepCardClassName,
            "flex flex-1 flex-col items-center gap-6 text-center",
          )}
        >
          <div className="flex flex-col gap-2">
            <h2 className="font-display-5 font-semibold !text-button-accent">
              {t("Enter your one-time code")}
            </h2>
            {outcome}
          </div>

          <div className="flex flex-col items-center gap-2">
            <Controller
              control={control}
              name="otp"
              rules={{
                required: t("Verification code is required"),
                pattern: {
                  value: /^\d{6}$/,
                  message: t("The code is 6 digits"),
                },
              }}
              render={({ field }) => (
                <OtpInput
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  invalid={Boolean(errors.otp)}
                />
              )}
            />
            <FieldError errors={[errors.otp]} />
          </div>

          <Button
            variant="brown"
            onClick={verifyOtp}
            isDisabled={isVerifyingOtp || isRequestingOtp}
            className="min-w-[240px]"
          >
            {isVerifyingOtp ? t("Verifying...") : t("Verify & continue")}
          </Button>

          <div className="flex flex-col items-center gap-1 text-sm text-foreground-tertiary">
            {expiresAt && (
              <p>
                {secondsLeft > 0
                  ? t("Code expires in {{time}}", {
                      time: formatCountdown(secondsLeft),
                    })
                  : t("The code has expired, please request a new one.")}
              </p>
            )}
            <p>
              {t("Didn't get it?")}{" "}
              <button
                type="button"
                onClick={requestOtp}
                disabled={isRequestingOtp || isLimited}
                className="font-semibold text-button-accent underline-offset-4 hover:underline disabled:opacity-50"
              >
                {isRequestingOtp ? t("Sending...") : t("Resend code")}
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  );
});

export default StepEmail;
