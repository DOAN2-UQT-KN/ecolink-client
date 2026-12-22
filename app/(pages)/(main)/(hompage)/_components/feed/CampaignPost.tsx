import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { TbHeart, TbHeartFilled } from 'react-icons/tb';

import type { FeedItemOf, IFeedItem, IFeedShift } from '@/apis/feed/models/feed';
import { useUpvote } from '@/apis/vote';
import { Button } from '@/components/client/shared/Button';
import AppImage from '@/components/ui/AppImage';
import { richTextToPlainText } from '@/components/ui/richTextValue';
import { useLocalizedDisplay } from '@/hooks/useLocalizedDisplay';
import { Link } from '@/libs/router';
import { cn } from '@/libs/utils';
import { JoinShiftsDialog } from '@/modules/ShiftRegistration';
import { Progress } from '@/components/ui/progress';
import { queryClient } from '@/libs/queryClient';
import { hhmm } from '@/utils/campaignLabels';
import { nextVotes, patchFeedItem } from '../../_services/feed.service';
import { ActionButton, SaveButton, ShareButton } from './PostActions';
import { PostCard, PostHeader } from './PostShell';

function ShiftChip({
  shift,
  selected,
  onToggle,
}: {
  shift: IFeedShift;
  selected: boolean;
  onToggle: () => void;
}) {
  const { t, i18n } = useTranslation();
  const note = shift.short_by > 0 ? t('short of people') : shift.over_max ? t('still taking more') : null;
  const target = shift.max_volunteers ?? shift.min_volunteers;
  const day = new Intl.DateTimeFormat(i18n.language, { weekday: 'short', day: '2-digit', month: '2-digit' }).format(
    new Date(shift.start_at),
  );
  const disabled = shift.started || shift.registered_by_me;
  return (
    <button
      type="button"
      aria-pressed={selected || shift.registered_by_me}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        'flex flex-col gap-1 rounded-lg border p-2 text-left text-xs transition-colors',
        selected || shift.registered_by_me
          ? 'border-[#665814] bg-[#c5d89d]/30'
          : 'border-[rgba(136,122,71,0.35)] bg-white hover:bg-[#c5d89d]/15',
        disabled && 'cursor-default',
      )}
    >
      <span className="font-semibold">
        {day}, {hhmm(shift.gather_at ?? shift.start_at)}
      </span>
      <span className="truncate text-foreground-tertiary">{shift.meeting_point_name ?? t('Meeting point')}</span>
      <Progress
        value={Math.min(100, Math.round((shift.registered_count / Math.max(target, 1)) * 100))}
        aria-label={t('{{n}} of {{target}} people', { n: shift.registered_count, target })}
        className="h-1.5 bg-button-accent/15 [&>[data-slot=progress-indicator]]:bg-button-accent"
      />
      <span className={cn('tabular-nums', shift.short_by > 0 && 'font-medium text-orange-700')}>
        {shift.registered_count}/{target}
        {note ? `, ${note}` : ''}
        {shift.registered_by_me ? ` · ${t('You are registered')}` : ''}
      </span>
    </button>
  );
}

function Registrants({ registrants }: { registrants: FeedItemOf<'campaign'>['payload']['registrants'] }) {
  const sample = registrants.sample.slice(0, 5);
  const [first] = registrants.sample;
  const more = registrants.count - sample.length;
  if (registrants.count <= 0) return null;
  return (
    <div className="flex items-center gap-2">
      <div className="flex -space-x-2" aria-hidden>
        {sample.map((u) =>
          u.avatar ? (
            <AppImage key={u.id} src={u.avatar} alt="" className="size-6 rounded-full object-cover ring-2 ring-white" />
          ) : (
            <span key={u.id} className="grid size-6 place-items-center rounded-full bg-[#c5d89d] text-[10px] font-semibold text-[#665814] ring-2 ring-white">
              {u.name.slice(0, 2).toUpperCase()}
            </span>
          ),
        )}
        {more > 0 && (
          <span className="grid size-6 place-items-center rounded-full bg-zinc-200 text-[10px] font-semibold text-foreground-secondary ring-2 ring-white">
            +{more}
          </span>
        )}
      </div>
      <p className="text-xs">
        {first ? (
          <Trans
            i18nKey="{{name}} and {{n}} others registered"
            values={{ name: first.name, n: registrants.count - 1 }}
            components={{ b: <b className="font-semibold" /> }}
          />
        ) : (
          <Trans i18nKey="{{n}} people registered" values={{ n: registrants.count }} components={{ b: <b className="font-semibold" /> }} />
        )}
      </p>
    </div>
  );
}

/** A campaign asking people to come and clean ("Rủ đi dọn", spec 4.3). */
export function CampaignPost({ item }: { item: FeedItemOf<'campaign'> }) {
  const { t } = useTranslation();
  const display = useLocalizedDisplay();
  const p = item.payload;
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const { mutate: upvote, isPending } = useUpvote();
  const href = `/campaigns/${p.campaign_id}`;
  const title = display.title(p);
  const description = richTextToPlainText(display.description(p));
  const held = p.shifts.filter((s) => s.registered_by_me).length;

  const toggle = (id: string) => {
    setError('');
    setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  };
  const register = () => {
    if (picked.length === 0 && held === 0) {
      setError(t('Pick at least one shift'));
      return;
    }
    setDialogOpen(true);
  };
  const support = () => {
    const undo = patchFeedItem(item.id, (i) => ({ ...i, payload: { ...p, votes: nextVotes(p.votes, 1) } }) as IFeedItem);
    upvote({ resource_id: p.campaign_id, resource_type: 'campaign' }, { onError: undo });
  };

  return (
    <PostCard label={title}>
      <PostHeader item={item} action={t('invites you to clean up')} />
      {p.banner && (
        <Link href={href} aria-label={title}>
          <AppImage src={p.banner} alt={title} className="aspect-[2/1] w-full rounded-lg object-cover" />
        </Link>
      )}
      <Link href={href} className="hover:underline">
        <h2 className="font-display-4 font-semibold leading-tight text-black">{title}</h2>
      </Link>
      {description && <p className="line-clamp-3 font-display-2 leading-relaxed text-foreground-secondary">{description}</p>}
      <p className="text-xs text-foreground-tertiary">
        {t('{{points}} meeting points · {{trash}} trash points', { points: p.meeting_point_count, trash: p.trash_point_count })}
      </p>
      <Registrants registrants={p.registrants} />
      {p.shifts.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">{t('Pick the shifts you can do')}</span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {p.shifts.map((s) => (
              <ShiftChip key={s.id} shift={s} selected={picked.includes(s.id)} onToggle={() => toggle(s.id)} />
            ))}
          </div>
          <Button type="button" size="medium" className="w-full sm:w-fit" onClick={register}>
            {held > 0 && picked.length === 0 ? t('Registered for {{n}} shift(s)', { n: held }) : t('Register for shifts')}
          </Button>
          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1 border-t border-[rgba(136,122,71,0.2)] pt-2">
        <ActionButton
          pressed={p.votes.my_vote === 1}
          disabled={isPending}
          onClick={support}
          icon={p.votes.my_vote === 1 ? <TbHeartFilled className="size-5" aria-hidden /> : <TbHeart className="size-5" aria-hidden />}
        >
          {t('Back this campaign')} {p.votes.upvote_count > 0 ? `· ${p.votes.upvote_count}` : ''}
        </ActionButton>
        <SaveButton item={item} saved={p.saved} resourceType="campaign" />
        <ShareButton path={href} />
      </div>
      <JoinShiftsDialog
        campaignId={p.campaign_id}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialShiftIds={picked}
        onRegistered={() => {
          setPicked([]);
          void queryClient.invalidateQueries({ queryKey: ['feed'] });
        }}
      />
    </PostCard>
  );
}
