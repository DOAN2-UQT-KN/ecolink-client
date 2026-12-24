import { type ReactNode, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { isOwnerRole } from '@/apis/organization/models/organization';
import { Skeleton } from '@/components/ui/skeleton';
import { useActingIdentity } from '@/hooks/useActingIdentity';
import { useRouter } from '@/libs/router';
import useOrgContextStore from '@/stores/useOrgContextStore';
import showMessage, { MessageLevel, MessageType } from '@/utils/showMessage';

import { useOrganizationDetail } from '../../_hooks/useOrganizationDetail';

/** Org hub gate (FR-020, FR-021): owners get the acting context synced to this org; anyone else is sent away. */
export default function OrgHubGuard({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { organization, myRole, isLoading } = useOrganizationDetail();
  const { active, setActiveId } = useActingIdentity();
  const redirected = useRef(false);

  const isOwner = Boolean(organization) && isOwnerRole(myRole);
  const denied = !isLoading && !isOwner;
  const orgId = organization?.id;

  // Sync only on entry / org change, not on activeId change: picking "Myself" here sets null before navigating away.
  useEffect(() => {
    if (isOwner && orgId && useOrgContextStore.getState().activeOrganizationId !== orgId) setActiveId(orgId);
  }, [isOwner, orgId, setActiveId]);

  useEffect(() => {
    // useRouter() is a new object each render, so fire the notice + redirect only once
    if (!denied || redirected.current) return;
    redirected.current = true;
    // Acting as this very org (ownership just lost): drop it, else the personal guard bounces back here.
    const elsewhere = active && active.id !== orgId ? active : null;
    if (active && !elsewhere) setActiveId(null);
    showMessage({ type: MessageType.Toast, level: MessageLevel.Warning, title: t('You do not manage this organization') });
    router.replace(elsewhere ? `/organizations/${elsewhere.slug}/manage/campaigns` : '/profile/account');
  }, [denied, active, orgId, setActiveId, router, t]);

  if (isOwner) return <>{children}</>;
  if (denied) return null;
  return (
    <div className="space-y-3 py-4">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}
