import { memo, useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { UpdateOrganizationPopover } from '@/app/(pages)/(main)/organizations/me/_components/UpdateOrganizationPopover';
import { Button } from '@/components/client/shared/Button';

import { GeneralInformation } from '../../_components/GeneralInformation';
import { useOrganizationDetail } from '../../_hooks/useOrganizationDetail';

export const OrgInfoTab = memo(function OrgInfoTab() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { organization, organizationId, canEditOrg } = useOrganizationDetail();
  const [isEditOpen, setIsEditOpen] = useState(false);

  const handleUpdated = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['organization', organizationId] });
    void queryClient.invalidateQueries({ queryKey: ['organization-join-requests', organizationId] });
  }, [queryClient, organizationId]);

  return (
    <div className="space-y-4">
      {canEditOrg ? (
        <div className="flex justify-end">
          <Button type="button" variant="brown" onClick={() => setIsEditOpen(true)}>
            {t('Edit information')}
          </Button>
        </div>
      ) : null}
      <GeneralInformation />
      <UpdateOrganizationPopover
        organization={organization ?? null}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        onUpdated={handleUpdated}
      />
    </div>
  );
});
