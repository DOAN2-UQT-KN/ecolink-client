import type { IAreaOrganization, ICreateSupportRequestRequest } from "@/apis/area/models/area";

export interface SupportFormValues {
  /** With what the confirmation shows: it also lists ticks made on other pages. */
  organizations: Pick<IAreaOrganization, "id" | "name" | "logo_url" | "contact_email">[];
  note: string;
}

export const SUPPORT_NOTE_MAX = 500;
export const SUPPORT_SEND_MAX = 100;

export const canBeAsked = (organization: IAreaOrganization) => !organization.next_allowed_at;

/** Ticks of every page, without the rows now shown that stopped being selectable. */
export const stillSelected = (values: SupportFormValues["organizations"], organizations: IAreaOrganization[]) =>
  values.filter((selected) => !organizations.some((item) => item.id === selected.id && !canBeAsked(item)));

export function toSupportRequest(
  areaId: string,
  values: SupportFormValues,
  organizations: IAreaOrganization[],
): ICreateSupportRequestRequest {
  const note = values.note.trim();
  return {
    areaId,
    organization_ids: stillSelected(values.organizations, organizations).map((item) => item.id),
    ...(note ? { note } : {}),
  };
}
