import type { AreaRiskLevel, CleanupOutcome, AreaSuggestion, SupportSkipReason, VerificationBlockedReason } from '@/apis/area/models/area';
import type { PillTone } from '@/components/ui/Pill';

export type AreaTab = 'history' | 'actions';
/** A part of the area page that a link can name. */
export type AreaSection = 'reports' | 'campaigns' | 'support' | 'verification';

/** The first is the fallback. */
export const AREA_TABS: readonly AreaTab[] = ['history', 'actions'];

export const AREA_SECTION_TABS: Record<AreaSection, AreaTab> = {
  reports: 'history',
  campaigns: 'history',
  support: 'actions',
  verification: 'actions',
};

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

/** Kept off the risk column's red, amber and green, so a suggestion is not read as a level. */
export const AREA_SUGGESTION_TONE: Record<AreaSuggestion, PillTone> = {
  TRACK_PROGRESS: 'blue',
  INVITE_ORGANIZATIONS: 'cyan',
  REQUEST_VERIFICATION: 'lime',
  CLEAR_BACKLOG: 'orange',
  NO_ACTION: 'neutral',
};

/** Section each suggestion links to; null is shown as plain text. */
export const AREA_SUGGESTION_TABS: Record<AreaSuggestion, AreaSection | null> = {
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
  COOLDOWN: 'You can invite again from {{date}}.',
};

export const AREA_HISTORY_PERIODS = [3, 6, 12, 24] as const;

export const AREA_CLEANUP_OUTCOME_LABELS: Record<CleanupOutcome, string> = {
  cleaned: 'Cleaned',
  partial: 'Partly cleaned',
};

/** The checks list says `unconfirmed` where the map and the progress card say `unanswered`. */
export const AREA_SPOT_STATUS_LABELS = {
  has_trash: 'Trash found',
  no_trash: 'No trash',
  disputed: 'Disputed',
  unanswered: 'Not yet confirmed',
  unconfirmed: 'Not yet confirmed',
} as const;

export const AREA_SPOT_STATUS_TONE: Record<keyof typeof AREA_SPOT_STATUS_LABELS, PillTone> = {
  has_trash: 'red',
  no_trash: 'green',
  disputed: 'amber',
  unanswered: 'neutral',
  unconfirmed: 'neutral',
};
