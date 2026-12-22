import React from "react";
import { useTranslation } from "react-i18next";
import { OrganizationMeProvider } from "./_context/OrganizationMeContext";
import { OrganizationSearchFilters } from "../(search)/_components/OrganizationSearchFilters";
import { OrganizationList } from "../(search)/_components/OrganizationList";
import { Button } from "@/components/client/shared/Button";
import { Link, useRouter } from "@/libs/router";
import { HiOutlinePlusCircle } from "react-icons/hi";

function MyOrganizationsPage() {
  const { t } = useTranslation();
  const router = useRouter();

  const handleCreateOrganization = React.useCallback(() => {
    router.push("/organizations/apply");
  }, [router]);

  return (
    <OrganizationMeProvider>
      <div className="">
        <div className="w-full flex items-center justify-end">
          <Button
            variant="brown"
            size="medium"
            className="h-[45px]"
            onClick={handleCreateOrganization}
          >
            <div className="flex items-center gap-2">
              <HiOutlinePlusCircle className="h-5 w-5" />
              {t("Add Organization")}
            </div>
          </Button>
        </div>
        <div className="flex flex-col gap-8 pt-8 animate-in fade-in slide-in-from-top-4 duration-500">
          <OrganizationSearchFilters />
          <OrganizationList
            showRole
            emptyAction={
              <Link href="/organizations" className="underline">
                {t("Discover organizations")}
              </Link>
            }
          />
        </div>
      </div>
    </OrganizationMeProvider>
  );
}

export default MyOrganizationsPage;
