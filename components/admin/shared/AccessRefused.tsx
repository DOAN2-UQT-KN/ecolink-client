import { useTranslation } from "react-i18next";
import { TbLock } from "react-icons/tb";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Link } from "@/libs/router";

/** Shown when the server answers 403: there is nothing to retry. */
export function AccessRefused() {
  const { t } = useTranslation();

  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <TbLock aria-hidden />
        </EmptyMedia>
        <EmptyTitle>
          <h2 className="font-display-5 font-semibold">{t("You do not have access to this page")}</h2>
        </EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild variant="outline">
          <Link href="/">{t("Back to home")}</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
