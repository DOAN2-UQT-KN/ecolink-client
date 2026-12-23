import { useState } from "react";
import { Info } from "lucide-react";

import { useAdminLayout } from "@/app/(pages)/(admin)/_context/AdminLayoutContext";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/libs/utils";

/** An info icon with a tooltip that opens by hover, focus and tap. */
export function InfoTooltip({ label, text }: { label: string; text: string }) {
  const [open, setOpen] = useState(false);
  const isDark = useAdminLayout().theme === "dark";

  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      {/* Radix closes on press and ignores touch; preventDefault skips that so a tap opens it. */}
      <TooltipTrigger
        type="button"
        aria-label={label}
        className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm focus-visible:outline-2 focus-visible:outline-primary"
        onPointerDown={(event) => event.preventDefault()}
        onClick={(event) => {
          event.preventDefault();
          setOpen(true);
        }}
      >
        <Info className="size-4" aria-hidden="true" />
      </TooltipTrigger>
      {/* Portalled outside the admin theme wrapper, so it carries the theme itself. */}
      <TooltipContent collisionPadding={8} className={cn("normal-case tracking-normal", isDark && "dark")}>
        {text}
      </TooltipContent>
    </Tooltip>
  );
}
