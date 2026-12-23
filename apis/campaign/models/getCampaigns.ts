import { ICampaign } from './campaign';
import { IPaginationResponse } from '@/types/PaginationResponse';

export interface IGetCampaignsRequest {
  search?: string;
  status?: number;
  statuses?: string;
  organizationId?: string;
  page?: number;
  limit?: number;
  latitude?: number;
  longitude?: number;
  radius_km?: number;

  is_owner?: boolean;
  /** Only campaigns where the caller holds an active shift registration (wins over is_owner). */
  joined?: boolean;
  /** Admin review queue: leave out organizations the admin belongs to. */
  excludeMemberOrgs?: boolean;
  /** Admin only: narrow to one area (specs/028). */
  area_id?: string;
  area_view?: string;
  month?: string;
}

export type IGetCampaignsResponse = IPaginationResponse<ICampaign[], 'campaigns'>;
