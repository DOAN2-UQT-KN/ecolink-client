import type {
  IMeetingPointView,
  MeetingPointCannotVote,
  MeetingPointDecisionCode,
} from '@/apis/campaign/models/verification';

/** English sentences; translate with `t()`. */
export const CANNOT_VOTE_LABEL: Record<MeetingPointCannotVote, string> = {
  closed: 'Voting on this meeting point is closed.',
  org_member: 'Members of the organization running the campaign cannot vote.',
  campaign_manager: "The campaign's managers cannot vote.",
  volunteer: 'Volunteers who attended the campaign cannot vote.',
};

export const DECISION_LABEL: Record<MeetingPointDecisionCode, string> = {
  score: 'Enough confirmations',
  layer1_pass: 'No objection and the photos passed the check',
  layer1_fail: 'The photos failed the automatic check',
  flag_timeout: 'The admin did not decide in time',
  admin: 'Decided by the admin',
};

/** The meeting point a notification pointed at: by id, or the one holding the waste point. */
export function findFocusPoint(
  pointId: string | null,
  reportId: string | null,
  meetingPoints: IMeetingPointView[] | undefined,
): string | null {
  if (pointId) return pointId;
  if (!reportId || !meetingPoints) return null;
  return (
    meetingPoints.find((mp) => mp.trash_points.some((tp) => tp.report_id === reportId))?.meeting_point_id ?? null
  );
}

/** Where to show the meeting point: its own position, else the first waste point that has one. */
export function meetingPointCoords(point: IMeetingPointView) {
  const firstWithCoords = point.trash_points.find((tp) => tp.report?.latitude != null && tp.report?.longitude != null);
  return {
    lat: point.latitude ?? firstWithCoords?.report?.latitude ?? null,
    lng: point.longitude ?? firstWithCoords?.report?.longitude ?? null,
  };
}
