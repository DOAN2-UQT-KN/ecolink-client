import { useTranslation } from "react-i18next";

export type LegalSection = { heading: string; paragraphs: string[] };

interface LegalPageProps {
  title: string;
  intro: string;
  sections: LegalSection[];
}

/** Shared layout of the privacy policy and the terms; every text is an i18n key. */
export default function LegalPage({ title, intro, sections }: LegalPageProps) {
  const { t } = useTranslation();
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6 py-6">
      <header className="flex flex-col gap-2">
        <h1 className="!font-display-7 font-semibold !text-button-accent">{t(title)}</h1>
        <p className="text-sm text-foreground-tertiary">{t("Last updated: December 28, 2026")}</p>
        <p>{t(intro)}</p>
      </header>
      {sections.map(({ heading, paragraphs }) => (
        <section key={heading} className="flex flex-col gap-2">
          <h2 className="font-display-5 font-semibold">{t(heading)}</h2>
          {paragraphs.map((text) => (
            <p key={text}>{t(text)}</p>
          ))}
        </section>
      ))}
      <section className="flex flex-col gap-2">
        <h2 className="font-display-5 font-semibold">{t("Contact")}</h2>
        <p>
          {t("Questions or requests about your data:")}{" "}
          <a className="underline" href="mailto:ungquangtri@gmail.com">
            ungquangtri@gmail.com
          </a>
        </p>
      </section>
    </article>
  );
}
