import type { IAreaOrganization, ICreateSupportRequestRequest } from "@/apis/area/models/area";

export interface SupportFormValues {
  organization_ids: string[];
  note: string;
}

export const SUPPORT_NOTE_MAX = 500;

export const canBeAsked = (organization: IAreaOrganization) => !organization.next_allowed_at;

/** Drops ids that stopped being selectable since they were ticked, and an empty note. */
export function toSupportRequest(
  areaId: string,
  values: SupportFormValues,
  organizations: IAreaOrganization[],
): ICreateSupportRequestRequest {
  const note = values.note.trim();
  return {
    areaId,
    organization_ids: organizations
      .filter((item) => canBeAsked(item) && values.organization_ids.includes(item.id))
      .map((item) => item.id),
    ...(note ? { note } : {}),
  };
}
