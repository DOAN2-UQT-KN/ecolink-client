/** Tier of a cell inside the active dumpsite-risk run (a rank, not a probability). */
export type RiskTier = 'high' | 'medium' | 'low';

export interface ICellRisk {
  tier: RiskTier;
  /** Admins only: the model cell and its relative score (0..1). Never show it as a percentage. */
  cell_key?: string;
  score?: number;
}

export interface IRecontaminationCell {
  cell_key: string;
  center_lat: number;
  center_lng: number;
  cleaned_at: string;
  outcome: 'cleaned' | 'partial' | string;
  reports_handled: number;
  /** Another campaign cleaned the cell again then; later reports count for that campaign. */
  recleaned_at: string | null;
  recurrence_count: number;
  first_recurrence_at: string | null;
  days_to_first_recurrence: number | null;
  risk: ICellRisk | null;
}

export interface ICampaignRecontamination {
  campaign_id: string;
  risk_model_version: string | null;
  summary: {
    cells_cleaned: number;
    /** "Điểm rác đã xử lý": reports handled on the campaign's cleanups. */
    reports_handled: number;
    cells_with_recurrence: number;
    high_risk_cells: number;
    median_days_to_first_recurrence: number | null;
  };
  cells: IRecontaminationCell[];
}
