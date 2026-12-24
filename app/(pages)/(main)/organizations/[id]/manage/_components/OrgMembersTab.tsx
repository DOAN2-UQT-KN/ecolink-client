import { memo } from 'react';
import { useTranslation } from 'react-i18next';

import { OrganizationInvitations } from '../../_components/OrganizationInvitations';
import { OrganizationJoinRequests } from '../../_components/OrganizationJoinRequests';
import { OrganizationMembers } from '../../_components/OrganizationMembers';
import { useOrganizationDetail } from '../../_hooks/useOrganizationDetail';

export const OrgMembersTab = memo(function OrgMembersTab() {
  const { t } = useTranslation();
  const { permissions } = useOrganizationDetail();

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h3 className="font-display-3">{t('Members')}</h3>
        <OrganizationMembers enabled />
      </section>
      {permissions?.can_approve_members ? (
        <section className="space-y-3">
          <h3 className="font-display-3">{t('Join requests')}</h3>
          <OrganizationJoinRequests enabled />
        </section>
      ) : null}
      {permissions?.can_invite ? (
        <section className="space-y-3">
          <h3 className="font-display-3">{t('Invitations')}</h3>
          <OrganizationInvitations enabled />
        </section>
      ) : null}
    </div>
  );
});
