import { useTranslation } from 'react-i18next';
import { TbThumbDown, TbThumbUp } from 'react-icons/tb';

import type { FeedItemOf, IFeedVotePayload } from '@/apis/feed/models/feed';
import { Button } from '@/components/client/shared/Button';
import { queryClient } from '@/libs/queryClient';
import { Link } from '@/libs/router';
import { BeforeAfterSlider } from '@/modules/BeforeAfterSlider';
import { NotCleanForm, useMeetingPointVote, useNow, useRemaining } from '@/modules/MeetingPointVote';
import { formatDistance } from '../../_services/feed.service';
import { PostCard, PostHeader } from './PostShell';

/** The viewer's own weight, in words (spec 4.2; Q1 = A: nobody else's weight or score). */
function WeightNote({ p }: { p: IFeedVotePayload }) {
  const { t, i18n } = useTranslation();
  const w = p.my_weight_preview;
  if (p.is_reporter) return <p className="text-sm text-[#6d7b36]">{t('You reported this trash point, so your vote counts 10 points.')}</p>;
  if (!w) return null;
  if (w.reason === 'zero_new_account') {
    return <p className="text-sm text-foreground-tertiary">{t('Your vote does not count yet: accounts count after 7 days.')}</p>;
  }
  if (w.reason === 'zero_unverified') {
    return <p className="text-sm text-foreground-tertiary">{t('Your vote does not count yet: verify your email to have it counted.')}</p>;
  }
  const distance = formatDistance(w.distance_m, i18n.language);
  return (
    <p className="text-sm text-foreground-tertiary">
      {distance
        ? t('You are {{distance}} away, so your vote counts {{w}} point(s). On the spot (under 30 m) it counts 3.', {
            distance,
            w: w.weight,
          })
        : t('Your vote counts {{w}} point(s). On the spot (under 30 m) it counts 3.', { w: w.weight })}
    </p>
  );
}

/** "Khu này đã sạch chưa?" for one meeting point (spec 4.2). */
export function VotePost({ item, hint }: { item: FeedItemOf<'vote'>; hint: boolean }) {
  const { t } = useTranslation();
  const now = useNow();
  const remaining = useRemaining();
  const p = item.payload;
  const titles = new Map(p.trash_points.map((tp) => [tp.report_id, tp.title ?? t('Trash point')]));
  const form = useMeetingPointVote(
    p.campaign_id,
    { meeting_point_id: p.meeting_point_id, my_vote: p.my_vote },
    p.trash_points,
    () => void queryClient.invalidateQueries({ queryKey: ['feed'] }),
  );
  const pairs = p.pairs
    .filter((x) => x.before_urls[0] && x.after_urls[0])
    .map((x) => ({ before: x.before_urls[0], after: x.after_urls[0], label: x.title }));
  const voters = p.votes.filter((v) => v.user);

  return (
    <PostCard label={t('Is this area clean now?')}>
      <PostHeader item={item} action={t('just cleaned a spot near you')} />
      <h3 className="font-display-4 font-semibold">{t('Is this area clean now?')}</h3>
      <Link href={`/campaigns/${p.campaign_id}/verify?point=${p.meeting_point_id}`} className="text-sm text-button-accent hover:underline">
        {p.meeting_point_name ?? p.campaign_title}
      </Link>
      <BeforeAfterSlider pairs={pairs} hint={hint} />
      <p className="text-sm">
        {t('{{time}} left', { time: remaining(p.window_ends_at, now) })} ·{' '}
        {t('{{n}} people voted', { n: p.up_count + p.down_count })}
      </p>
      {voters.length > 0 && (
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-foreground-tertiary" aria-label={t('Votes')}>
          {voters.slice(0, 8).map((v) => (
            <li key={`${v.user?.id}-${v.created_at}`}>
              {v.user?.name}: {v.value === 'up' ? t('It is clean') : t('Not clean')}
            </li>
          ))}
        </ul>
      )}
      {p.can_vote ? (
        <>
          <WeightNote p={p} />
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              size="medium"
              variant={form.selected === 'up' ? 'green' : 'outlined-green'}
              iconLeft={<TbThumbUp aria-hidden />}
              isLoading={form.acting === 'up'}
              isDisabled={form.busy}
              aria-pressed={form.selected === 'up'}
              onClick={form.onClickClean}
            >
              {t('It is clean')}
            </Button>
            <Button
              type="button"
              size="medium"
              variant={form.selected === 'down' ? 'brown' : 'outlined-brown'}
              iconLeft={<TbThumbDown aria-hidden />}
              isDisabled={form.busy}
              aria-pressed={form.selected === 'down'}
              onClick={form.onClickNotClean}
            >
              {t('Not clean')}
            </Button>
          </div>
          {form.downOpen && (
            <NotCleanForm meetingPointId={p.meeting_point_id} cleaned={p.trash_points} titleById={titles} form={form} />
          )}
        </>
      ) : (
        p.cannot_vote_reason !== 'closed' && (
          <p className="rounded-lg bg-zinc-50 p-2 text-sm text-foreground-tertiary">
            {t('You take part in this campaign, so you cannot vote on it')}
          </p>
        )
      )}
    </PostCard>
  );
}
