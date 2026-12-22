import { memo, Suspense, useEffect, useState } from "react";

import { cn } from "@/libs/utils";

import { GiftProvider } from "./_context/GiftContext";
import { FormFilter } from "./_components/FormFilter";
import { GiftList } from "./_components/GiftList";

const GiftsPageContent = memo(function GiftsPageContent() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-7xl">
      <div
        className={cn(
          "sticky top-14 z-[45] -mx-(--page-px) mb-8 bg-background-primary px-(--page-px) pb-4",
          isScrolled ? "pt-[100px]" : "pt-0",
        )}
      >
        <FormFilter />
      </div>

      <GiftList />
    </div>
  );
});

export default function GiftsPage() {
  return (
    <Suspense fallback={null}>
      <GiftProvider>
        <GiftsPageContent />
      </GiftProvider>
    </Suspense>
  );
}
