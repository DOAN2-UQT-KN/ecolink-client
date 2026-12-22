import { useParams } from '@/libs/router';

import { CampaignList } from '../_components/CampaignList';
import { OrganizationDetailProvider } from '../_context/OrganizationDetailContext';
import OrgHubGuard from './_components/OrgHubGuard';
import { OrgHubHeader } from './_components/OrgHubHeader';
import { OrgInfoTab } from './_components/OrgInfoTab';
import { OrgMembersTab } from './_components/OrgMembersTab';

export default function OrganizationHubPage() {
  const { slug, tab } = useParams<{ slug: string; tab: string }>();
  if (!slug) return null;

  return (
    // key resets the guard's one-shot redirect when the acting org (slug) changes
    <OrganizationDetailProvider key={slug} organizationSlug={slug}>
      <OrgHubGuard>
        <div className="max-w-7xl mx-auto w-full px-4 lg:px-8 pb-10 space-y-6">
          <OrgHubHeader />
          {tab === 'members' ? (
            <OrgMembersTab />
          ) : tab === 'campaigns' ? (
            <CampaignList enabled withFilters />
          ) : (
            <OrgInfoTab />
          )}
        </div>
      </OrgHubGuard>
    </OrganizationDetailProvider>
  );
}
