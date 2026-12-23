import { IBaseResponse } from "@/types/BaseResponse";
import { IOrganization } from "./organization";
import { IMember } from "./organizationMembers";
import { IPaginationResponse } from "@/types/PaginationResponse";

export interface IUpdateOrganizationRequest {
  name?: string;
  description?: string;
  logo_url?: string;
  /** `null` removes the image. */
  background_url?: string | null;
  contact_email?: string;
  /** The complete new set; omitted leaves it unchanged. */
  area_ids?: number[];
}

export type IGetOrganizationByIdResponse = IBaseResponse<{
  organization: IOrganization;
}>;

export type IUpdateOrganizationResponse = IBaseResponse<{
  organization: IOrganization;
}>;

export type IVerifyOrganizationRequest = {
  status?: number;
  id: string;
  reject_reason?: string | null;
};

export type IVerifyOrganizationResponse = IBaseResponse<{
  organization: IOrganization;
}>;

export type IResendContactEmailResponse = IBaseResponse<{
  organization: IOrganization;
}>;


export interface IGetMembersRequest {
  organization_id: string;
  page?: number;
  limit?: number;
  sort_by?: "created_at" | "updated_at";
  sort_order?: "asc" | "desc";
}

export type IGetMembersResponse = IPaginationResponse<IMember[], "members">   
