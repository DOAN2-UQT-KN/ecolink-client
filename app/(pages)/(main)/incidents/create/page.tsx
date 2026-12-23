import Address from "./_components/Address";
import FileUpload from "./_components/FileUpload";
import Information from "./_components/Information";
import FormServerError from "./_components/FormServerError";

import { IncidentProvider } from "./_context/IncidentContext";
import { useIncident } from "./_hooks/useIncident";
import { Button } from "@/components/client/shared/Button";

import { useTranslation } from "react-i18next";
import { useCallback } from "react";
import { useSearchParams } from "@/libs/router";
import showMessage, { MessageLevel, MessageType } from "@/utils/showMessage";

function CreateIncidentContent() {
  const { t } = useTranslation("common");
  const { form, onSubmit, isPending, isUploading } = useIncident();

  const handleCreate = useCallback(() => {
    form.handleSubmit(onSubmit, (validationErrors) => {
      showMessage({ type: MessageType.Toast, level: MessageLevel.Error, title: t("Please complete the required fields") });
      const targetId =
        validationErrors.detailAddress ||
        validationErrors.latitude ||
        validationErrors.longitude
          ? "incident-address"
          : validationErrors.category || validationErrors.wasteTypes
            ? "report-category"
            : validationErrors.images
              ? "incident-images"
              : undefined;
      if (targetId) {
        document.getElementById(targetId)?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
    })();
  }, [form, onSubmit, t]);

  return (
    <div className="w-full h-full">
      {/* Main panel */}
      <div
        className={`
          flex flex-col gap-[30px] w-full h-full
        `}
      >
        <div className="md:grid md:grid-cols-2 flex flex-col gap-[30px] w-full h-full">
          <Information />
          <Address />
        </div>
        <div className="w-full h-full">
          <FileUpload />
        </div>
      </div>

      <div className="flex flex-col items-end gap-3 pt-5">
        <FormServerError />
        <Button
          variant="brown"
          onClick={handleCreate}
          disabled={isPending || isUploading}
        >
          {isUploading
            ? t("Uploading...")
            : isPending
            ? t("Creating...")
            : t("Create")}
        </Button>
      </div>
    </div>
  );
}

export default function CreateIncidentPage() {
  const riskCell = useSearchParams().get("risk_cell");
  return (
    // Leaving a risk cell for a plain report keeps this route: the key drops the locked place.
    <IncidentProvider key={riskCell ?? ""}>
      <CreateIncidentContent />
    </IncidentProvider>
  );
}
