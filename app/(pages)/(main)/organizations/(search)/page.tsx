import { useState, useEffect, memo } from "react";

import { cn } from "@/libs/utils";

import { OrganizationSearchProvider } from "./_context/OrganizationSearchContext";
import { OrganizationSearchFilters } from "./_components/OrganizationSearchFilters";
import { OrganizationList } from "./_components/OrganizationList";

const OrganizationsExplorePage = memo(function OrganizationsExplorePage() {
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
