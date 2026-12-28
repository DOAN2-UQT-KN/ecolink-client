import { useTranslation } from "react-i18next";

import { AiProviders } from "./_components/AiProviders";

export default function AdminSettingsPage() {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <h1 className="font-semibold text-2xl tracking-tight">{t("Settings")}</h1>
      <AiProviders />
    </div>
  );
}
