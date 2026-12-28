import { setDefaultOptions } from "date-fns";
import { enUS, vi } from "date-fns/locale";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import enCommon from "./locales/en/common.json";
import viCommon from "./locales/vi/common.json";

// date-fns `format()` follows the app language without passing a locale each time.
i18n.on("languageChanged", (lng) => setDefaultOptions({ locale: lng.startsWith("vi") ? vi : enUS }));

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: {
        common: enCommon,
      },
      vi: {
        common: viCommon,
      },
    },

    // Keep initial language deterministic for SSR hydration.
    lng: "en",
    fallbackLng: "en",

    ns: ["common"],
    defaultNS: "common",

    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
