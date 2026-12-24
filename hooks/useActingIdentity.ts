import { useGetMyOrganizations } from '@/apis/organization/getMyOrganizations';
import { STATUS } from '@/constants/status';
import useAuthStore from '@/stores/useAuthStore';
import useOrgContextStore from '@/stores/useOrgContextStore';

const NO_ORGS: never[] = []; // stable reference so consumers' deps don't change every render

/** Acting identity: `active` is the owned org the user acts as, `null` means "Myself". */
export const useActingIdentity = () => {
  const user = useAuthStore((s) => s.user);
  const signedIn = useAuthStore((s) => s.has_hydrated && s.is_authenticated) && Boolean(user);
  const activeId = useOrgContextStore((s) => s.activeOrganizationId);
  const setActiveId = useOrgContextStore((s) => s.setActiveOrganizationId);

  // shortcut: first 50 owned orgs, page if an owner exceeds 50
  const { data, isSuccess, isError, isLoading, refetch } = useGetMyOrganizations(
    { is_owner: true, status: STATUS.ACTIVE, page: 1, limit: 50, sort_by: 'name', sort_order: 'asc' },
    { enabled: signedIn },
  );
  const owned = data?.data?.organizations ?? NO_ORGS;
  const active = owned.find((o) => o.id === activeId) ?? null;

  return { owned, active, activeId, setActiveId, isSuccess, isError, isLoading, refetch };
};
