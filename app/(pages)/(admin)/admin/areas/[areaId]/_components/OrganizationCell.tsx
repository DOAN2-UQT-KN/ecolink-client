import { useState, type ReactNode } from "react";

interface OrganizationCellProps {
  name: string;
  logoUrl?: string | null;
  email?: string | null;
  children?: ReactNode;
}

/** Logo (or two letters), name and email, as on the admin organizations page. */
export function OrganizationCell({ name, logoUrl, email, children }: OrganizationCellProps) {
  const [brokenUrl, setBrokenUrl] = useState<string>();

  return (
    <div className="flex items-center gap-3 text-left">
      {logoUrl && logoUrl !== brokenUrl ? (
        <img
          src={logoUrl}
          alt=""
          onError={() => setBrokenUrl(logoUrl)}
          className="size-9 shrink-0 rounded-full object-cover ring-1 ring-zinc-300 dark:ring-zinc-600"
        />
      ) : (
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-zinc-200 font-display-1 uppercase text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
        >
          {Array.from(name).slice(0, 2).join("")}
        </span>
      )}
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        <p className="font-medium">{name}</p>
        {email && <p className="text-xs font-normal text-muted-foreground">{email}</p>}
        {children}
      </div>
    </div>
  );
}
