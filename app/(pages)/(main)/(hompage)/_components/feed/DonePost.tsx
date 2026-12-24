import { useTranslation } from 'react-i18next';
import { TbHeartHandshake } from 'react-icons/tb';

import type { FeedItemOf, IFeedItem } from '@/apis/feed/models/feed';
import { useThankCampaign } from '@/apis/campaign/thankCampaign';
import { useUnthankCampaign } from '@/apis/campaign/unthankCampaign';
import { useLocalizedDisplay } from '@/hooks/useLocalizedDisplay';
import { Link } from '@/libs/router';
import { BeforeAfterSlider } from '@/modules/BeforeAfterSlider';
import showMessage, { MessageLevel, MessageType } from '@/utils/showMessage';
import { patchFeedItem } from '../../_services/feed.service';
import { ActionButton, ShareButton } from './PostActions';
import { PostCard, PostHeader } from './PostShell';

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center rounded-lg bg-[#c5d89d]/25 p-2 text-center">
      <span className="font-display-5 font-semibold text-[#665814]">{value}</span>
      <span className="text-xs text-foreground-tertiary">{label}</span>
    </div>
  );
}

/** A campaign done in the last 14 days ("Đã sạch", spec 4.5). */
export function DonePost({ item, hint }: { item: FeedItemOf<'done'>; hint: boolean }) {
  const { t, i18n } = useTranslation();
  const display = useLocalizedDisplay();
  const p = item.payload;
  const title = display.title(p);
  const { mutate: thank, isPending: thanking } = useThankCampaign();
  const { mutate: unthank, isPending: unthanking } = useUnthankCampaign();
  const href = `/campaigns/${p.campaign_id}`;
  const pairs = p.pairs
    .filter((x) => x.before_urls[0] && x.after_urls[0])
    .map((x) => ({ before: x.before_urls[0], after: x.after_urls[0] }));
  const mine = p.my_contribution;

  const toggleThanks = () => {
    const on = !p.thanked_by_me;
    const undo = patchFeedItem(
      item.id,
      (i) => ({ ...i, payload: { ...p, thanked_by_me: on, thanks_count: p.thanks_count + (on ? 1 : -1) } }) as IFeedItem,
    );
    (on ? thank : unthank)(p.campaign_id, {
      onSuccess: () =>
        on && showMessage({ type: MessageType.Toast, level: MessageLevel.Success, title: t('Thanks sent to the team') }),
      onError: undo,
    });
  };

  return (
    <PostCard label={title}>
      <PostHeader item={item} action={t('finished a campaign')} />
      <Link href={href} className="hover:underline">
        <h3 className="font-display-4 font-semibold">{title}</h3>
      </Link>
      <BeforeAfterSlider pairs={pairs} hint={hint} />
      <div className="grid grid-cols-3 gap-2">
        <Stat value={String(p.attendee_count)} label={t('people came')} />
        <Stat value={new Intl.NumberFormat(i18n.language).format(p.waste_kg)} label={t('kg collected')} />
        <Stat value={`${p.cleaned_count}/${p.trash_point_count}`} label={t('trash points clean')} />
      </div>
      {mine && (
        <p className="rounded-lg bg-emerald-50 p-2 text-sm text-emerald-800">
          {t('You took part in {{a}}/{{b}} shift(s) and earned +{{x}} green points', {
            a: mine.attended_shifts,
            b: mine.total_shifts,
            x: mine.points,
          })}
        </p>
      )}
      {p.attendees_sample.length > 0 && (
        <p className="text-xs text-foreground-tertiary">{p.attendees_sample.map((a) => a.name).join(', ')}</p>
      )}
      <div className="flex flex-wrap items-center gap-1 border-t border-[rgba(136,122,71,0.2)] pt-2">
        <ActionButton
          pressed={p.thanked_by_me}
          disabled={thanking || unthanking}
          onClick={toggleThanks}
          icon={<TbHeartHandshake className="size-5" aria-hidden />}
        >
          {t('Thank the cleanup team')} {p.thanks_count > 0 ? `· ${p.thanks_count}` : ''}
        </ActionButton>
        <ShareButton path={href} />
      </div>
    </PostCard>
  );
}
