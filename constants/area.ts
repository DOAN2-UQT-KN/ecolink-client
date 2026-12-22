import type { AreaRiskLevel, CleanupOutcome, AreaSuggestion, SupportSkipReason, VerificationBlockedReason } from '@/apis/area/models/area';
import type { PillTone } from '@/components/ui/Pill';

export type AreaTab = 'reports' | 'campaigns' | 'support' | 'verification' | 'history';

/** The first is the fallback. */
export const AREA_TABS: readonly AreaTab[] = ['reports', 'campaigns', 'support', 'verification', 'history'];

/** Labels are untranslated English (i18n keys); call `t()` at the call site. */
export const AREA_RISK_LABELS: Record<AreaRiskLevel, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  none: 'No forecast',
};

export const AREA_RISK_TONE: Record<AreaRiskLevel, PillTone> = {
  high: 'red',
  medium: 'amber',
  low: 'green',
  none: 'neutral',
};

export const AREA_SUGGESTION_LABELS: Record<AreaSuggestion, string> = {
  TRACK_PROGRESS: 'Track progress',
  INVITE_ORGANIZATIONS: 'Invite organizations to support',
  // Own key: "Request verification" already reads differently in Vietnamese elsewhere.
  REQUEST_VERIFICATION: 'Request verification_area',
  CLEAR_BACKLOG: 'Prioritize clearing the backlog',
  NO_ACTION: 'No action needed',
};

/** Tab each suggestion links to; null is shown as plain text. */
export const AREA_SUGGESTION_TABS: Record<AreaSuggestion, AreaTab | null> = {
  TRACK_PROGRESS: 'campaigns',
  INVITE_ORGANIZATIONS: 'support',
  REQUEST_VERIFICATION: 'verification',
  CLEAR_BACKLOG: 'reports',
  NO_ACTION: null,
};

/** `ALREADY_ASKED` takes `{{date}}` (`next_allowed_at`). */
export const AREA_SUPPORT_SKIP_LABELS: Record<SupportSkipReason, string> = {
  ALREADY_ASKED: 'Already asked about this area. Can be asked again from {{date}}.',
  NOT_ELIGIBLE: 'This organization cannot receive a request for this area now.',
};

/** `COOLDOWN` takes `{{date}}` (`next_allowed_at`). */
export const AREA_VERIFICATION_BLOCKED_LABELS: Record<VerificationBlockedReason, string> = {
  NO_FORECAST: 'There is no active forecast, so there are no spots to verify.',
  NO_SPOT_LEFT: 'There is no spot left to verify in this area.',
  COOLDOWN: 'Residents were notified about this area in the last 7 days. You can invite again from {{date}}.',
};

export const AREA_HISTORY_PERIODS = [3, 6, 12, 24] as const;

export const AREA_CLEANUP_OUTCOME_LABELS: Record<CleanupOutcome, string> = {
  cleaned: 'Cleaned',
  partial: 'Partly cleaned',
};
