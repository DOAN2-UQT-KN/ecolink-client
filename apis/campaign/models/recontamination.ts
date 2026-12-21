/** Tier of a cell inside the active dumpsite-risk run (a rank, not a probability). */
export type RiskTier = 'high' | 'medium' | 'low';

export interface ICellRisk {
  cell_key: string;
  /** The model's relative score (0..1). Never show it as a percentage. */
  score: number;
  tier: RiskTier;
  /** "Top N %" of the run's cells. */
  top_percent: number;
}

export interface IRecontaminationCell {
  cell_key: string;
  center_lat: number;
  center_lng: number;
  cleaned_at: string;
  outcome: 'cleaned' | 'partial' | string;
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
    cells_with_recurrence: number;
    high_risk_cells: number;
    median_days_to_first_recurrence: number | null;
  };
  cells: IRecontaminationCell[];
}
