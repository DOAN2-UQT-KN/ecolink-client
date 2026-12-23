import { useState, useEffect, memo } from "react";
import { useTranslation } from "react-i18next";
import { HiOutlinePlusCircle } from "react-icons/hi";

import { Link } from "@/libs/router";
import { cn } from "@/libs/utils";

import { OrganizationSearchProvider } from "./_context/OrganizationSearchContext";
import { OrganizationSearchFilters } from "./_components/OrganizationSearchFilters";
import { OrganizationList } from "./_components/OrganizationList";

const OrganizationsExplorePage = memo(function OrganizationsExplorePage() {
  const { t } = useTranslation();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <OrganizationSearchProvider>
      <div className="max-w-7xl mx-auto w-full relative">
        <div className="flex justify-end pb-4">
          <Link href="/organizations/apply" className="btn btn-brown btn-medium btn-enabled h-[45px] gap-2">
            <HiOutlinePlusCircle className="h-5 w-5" aria-hidden />
            {t("Register an organization")}
          </Link>
        </div>

        <div
          className={cn(
            "sticky top-14 z-[45] bg-background-primary pb-4 -mx-(--page-px) px-(--page-px) mb-8",
            isScrolled ? "pt-[100px]" : "pt-0",
          )}
        >
          <OrganizationSearchFilters />
        </div>

        <OrganizationList />
      </div>
    </OrganizationSearchProvider>
  );
});

export default OrganizationsExplorePage;
