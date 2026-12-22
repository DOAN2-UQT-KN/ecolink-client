import type { MeetingPointVoteValue } from '@/apis/campaign/models/verification';
import type { GeoPoint } from '@/libs/geo';

/** What the vote form needs of a meeting point: the verification page's view and the feed's post both fit. */
export interface VotablePoint {
  meeting_point_id: string;
  my_vote: { value: MeetingPointVoteValue; flagged_report_ids: string[] } | null;
}

export type VotableTrashPoint = { report_id: string };

export const NOTE_MAX = 1000;

/** Waste points ticked when the "not clean" form opens: the saved vote's, or the only cleaned one. */
export function initialFlagged(point: VotablePoint, cleaned: VotableTrashPoint[]): string[] {
  return point.my_vote?.flagged_report_ids.length
    ? point.my_vote.flagged_report_ids
    : cleaned.length === 1
      ? [cleaned[0].report_id]
      : [];
}

/** The i18n key of what a "not clean" vote is missing, or null. */
export function downVoteError(flagged: string[], note: string, photoUrl: string | null): string | null {
  if (flagged.length === 0) return 'Pick at least one waste point that is not clean.';
  if (!note.trim() && !photoUrl) return 'Add a note or a photo to say what is not clean.';
  return null;
}

export function buildVotePayload(
  campaignId: string,
  meetingPointId: string,
  value: MeetingPointVoteValue,
  down: { flagged: string[]; note: string; photoUrl: string | null },
  pos: GeoPoint | null,
) {
  return {
    campaign_id: campaignId,
    meeting_point_id: meetingPointId,
    value,
    ...(value === 'down'
      ? {
          report_ids: down.flagged,
          ...(down.note.trim() ? { note: down.note.trim() } : {}),
          ...(down.photoUrl ? { photo_url: down.photoUrl } : {}),
        }
      : {}),
    ...(pos
      ? { latitude: pos.lat, longitude: pos.lng, accuracy: pos.accuracy }
      : {}),
  };
}

/** Whole hours and minutes left until `iso` (never negative). */
export function remainingParts(iso: string, now: number) {
  const minutes = Math.max(0, Math.round((new Date(iso).getTime() - now) / 60_000));
  return { h: Math.floor(minutes / 60), m: minutes % 60 };
}
