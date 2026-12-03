import { memo } from 'react';
import { useTranslation } from 'react-i18next';

import { Link } from '@/libs/router';

import { useOrganizationDetail } from '../../_hooks/useOrganizationDetail';

export const OrgHubHeader = memo(function OrgHubHeader() {
  const { t } = useTranslation();
  const { organization } = useOrganizationDetail();
  if (!organization) return null;

  const logoUrl = organization.logo_url?.trim();

  return (
    <header className="flex flex-wrap items-center gap-4 rounded-xl border border-[rgba(136,122,71,0.5)] bg-white/80 p-4 shadow-sm">
      {logoUrl ? (
        <img src={logoUrl} alt="" className="h-14 w-14 shrink-0 rounded-full border border-[rgba(136,122,71,0.5)] object-cover" />
      ) : (
        <div className="font-display-4 flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#887A47]/15 text-[#887A47]" aria-hidden>
          {organization.name.trim().charAt(0).toUpperCase()}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-display-1 text-sm text-muted-foreground">{t('Organization workspace')}</p>
        <h2 className="font-display-5 truncate">{organization.name}</h2>
      </div>
      <Link
        href={`/organizations/${organization.slug}`}
        className="font-display-1 text-sm text-[#887A47] underline-offset-4 hover:underline"
      >
        {t('View public page')}
      </Link>
    </header>
  );
});
