import { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/client/shared/Button";
import { useApplication } from "../_hooks/useApplication";
import Stepper from "./Stepper";
import StepEmail from "./StepEmail";
import { stepCardClassName } from "@/components/client/shared/ApplicationPageLayout";
import StepProfile from "./StepProfile";
import StepContact from "./StepContact";
import StepOwners from "./StepOwners";
import StepDocuments from "./StepDocuments";
import StepReview from "./StepReview";

/**
 * The step-by-step form: the email gate for a new application, or the draft editor behind
 * the tracking link. Must render inside `ApplicationProvider`, which decides which steps
 * exist.
 */
export function ApplyForm({
  notice,
}: {
  /** Shown above the stepper, e.g. the reviewer's note on a resubmission. */
  notice?: ReactNode;
}) {
  const { t } = useTranslation();
  const {
    step,
    stepIndex,
    application,
    back,
    next,
    submit,
    isSubmitting,
    saveDraft,
    isSaving,
  } = useApplication();

  // The first step of the editor has nothing before it to go back to.
  const canGoBack = stepIndex > 0;
  const isRevision = application?.status === "NEEDS_REVISION";

  return (
    <div className="w-full h-full">
      <div className="flex flex-col gap-[30px] w-full h-full">
        {notice}

        <Stepper />

        {/* The email step draws its own two cards side by side; the rest share one. */}
        {step === "email" ? (
          <StepEmail />
        ) : (
          <div className={stepCardClassName}>
            {step === "profile" && <StepProfile />}
            {step === "contact" && <StepContact />}
            {step === "owners" && <StepOwners />}
            {step === "documents" && <StepDocuments />}
            {step === "review" && <StepReview />}
          </div>
        )}

        {step !== "email" && (
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <div className="flex gap-3">
              {canGoBack && (
                <Button variant="outlined-brown" onClick={back}>
                  {t("Back")}
                </Button>
              )}
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <Button
                variant="outlined-brown"
                onClick={() => void saveDraft()}
                isDisabled={isSaving || isSubmitting}
              >
                {isSaving ? t("Saving...") : t("Save draft")}
              </Button>
              {step === "review" ? (
                <Button
                  variant="brown"
                  onClick={submit}
                  isDisabled={isSubmitting}
                >
                  {isSubmitting
                    ? t("Submitting...")
                    : isRevision
                      ? t("Resubmit application")
                      : t("Submit application")}
                </Button>
              ) : (
                <Button variant="brown" onClick={next} isDisabled={isSaving}>
                  {t("Continue")}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ApplyForm;
