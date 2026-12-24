import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { HiMapPin } from 'react-icons/hi2';
import { TbAlertTriangle, TbBuildingCommunity, TbCategory, TbEye, TbEyeFilled, TbThumbDown, TbThumbDownFilled, TbTrash } from 'react-icons/tb';

import type { IIncident } from '@/apis/incident/models/incident';
import type { FeedItemOf, IFeedItem } from '@/apis/feed/models/feed';
import { useDownvote, useUpvote } from '@/apis/vote';
import { StatusTag } from '@/components/ui/StatusTag';
import { RichTextContent } from '@/components/ui/RichTextContent';
import AppImage from '@/components/ui/AppImage';
import { richTextToPlainText } from '@/components/ui/richTextValue';
import { REPORT_CATEGORIES, WASTE_TYPES } from '@/constants/reportVerification';
import { getSeverityLevel } from '@/constants/severity';
import { useLocalizedDisplay } from '@/hooks/useLocalizedDisplay';
import { Link } from '@/libs/router';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/libs/utils';
import showMessage, { MessageLevel, MessageType } from '@/utils/showMessage';
import { nextVotes, patchFeedItem, REPORT_STEPS } from '../../_services/feed.service';
import { ActionButton, SaveButton, ShareButton } from './PostActions';
import { PostCard, PostHeader } from './PostShell';

function Steps({ step }: { step: number }) {
  const { t } = useTranslation();
  return (
    <ol className="grid grid-cols-4 gap-1" aria-label={t('Progress')}>
      {REPORT_STEPS.map((label, i) => {
        const done = i + 1 <= step;
        return (
          <li key={label} aria-current={i + 1 === step ? 'step' : undefined} className="flex flex-col gap-1">
            <span className={cn('h-1.5 rounded-full', done ? 'bg-[#6d7b36]' : 'bg-zinc-200')} />
            <span className={cn('text-[11px] leading-tight', done ? 'text-[#6d7b36]' : 'text-foreground-tertiary')}>
              {t(label)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

type ReportPayload = FeedItemOf<'report'>['payload'];
type Fact = { label: string; icon: typeof TbTrash; value: ReactNode };

function PhotoGrid({ images, title, href, all }: { images: ReportPayload['images']; title: string; href: string; all: boolean }) {
  const shown = all ? images : images.slice(0, 6);
  const extra = images.length - shown.length;
  if (shown.length === 0) return null;
  return (
    <Link href={href} aria-label={title} className="grid w-full max-w-3xl grid-cols-3 gap-1">
      {shown.map((img, i) => (
        <div key={img.url} className="relative aspect-square overflow-hidden rounded-lg bg-muted">
          <AppImage src={img.url} alt={title} className="h-full w-full object-cover" />
          {i === shown.length - 1 && extra > 0 && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/50 font-display-7 text-white">+{extra}</span>
          )}
        </div>
      ))}
    </Link>
  );
}

function Facts({ p, handledBy }: { p: ReportPayload; handledBy?: IIncident['handled_by'] }) {
  const { t } = useTranslation();
  const facts = [
    p.waste_types.length > 0 && { label: t('Waste type'), icon: TbTrash, value: p.waste_types.map((w) => t(WASTE_TYPES.find((x) => x.value === w)?.label ?? w)).join(', ') },
    p.category && p.category !== 'OTHER' && { label: t('Category'), icon: TbCategory, value: t(REPORT_CATEGORIES.find((c) => c.value === p.category)?.label ?? p.category) },
    p.severity_level && getSeverityLevel(p.severity_level) && { label: t('Severity'), icon: TbAlertTriangle, value: t('Level {{n}}/5', { n: p.severity_level }) },
    handledBy && {
      label: t('Handled by'),
      icon: TbBuildingCommunity,
      value: (
        <Link href={`/organizations/${handledBy.slug ?? handledBy.id}`} className="font-medium text-foreground-primary hover:underline">
          {handledBy.name}
        </Link>
      ),
    },
  ].filter(Boolean) as Fact[];
  if (facts.length === 0) return null;
  return (
    <div className="grid grid-cols-2 gap-3 border-y border-border/50 py-4">
      {facts.map(({ label, icon: Icon, value }) => (
        <div key={label} className="flex min-w-0 items-center gap-2.5">
          <div className="rounded-lg p-2 text-foreground-secondary">
            <Icon aria-hidden size={18} />
          </div>
          <div className="flex min-w-0 flex-col items-start">
            <span className="text-[10px] font-bold uppercase tracking-wider text-foreground-tertiary">{label}</span>
            <span className="font-display-1 whitespace-normal text-foreground-secondary">{value}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function AiRecommendation({ markdown }: { markdown: string }) {
  const { t } = useTranslation();
  return (
    <section className="rounded-lg border border-border/60 bg-white/70 p-4">
      <h3 className="mb-2 font-display-3 font-semibold text-black">{t('AI recommendation')}</h3>
      <div className="prose prose-sm max-w-none text-foreground-secondary">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
      </div>
    </section>
  );
}

/**
 * A new trash point ("Điểm rác mới", spec 4.4).
 * `listMode`: the incident list, which also shows the status tag.
 * `detail`: the report page; the incident adds the full description, all photos, the handling
 * organization and the AI recommendation, and the title is no longer a link.
 */
export function ReportPost({
  item,
  listMode = false,
  detail,
}: {
  item: FeedItemOf<'report'>;
  listMode?: boolean;
  detail?: IIncident;
}) {
  const { t } = useTranslation();
  const display = useLocalizedDisplay();
  const p = item.payload;
  const { mutate: upvote, isPending: upPending } = useUpvote();
  const { mutate: downvote, isPending: downPending } = useDownvote();
  const href = `/incidents/${p.report_id}`;
  const title = display.title(p) || t('Trash point');
  const description = richTextToPlainText(display.description(p));
  const vote = (side: 1 | -1) => {
    const undo = patchFeedItem(item.id, (i) => ({ ...i, payload: { ...p, votes: nextVotes(p.votes, side) } }) as IFeedItem);
    const run = side === 1 ? upvote : downvote;
    run(
      { resource_id: p.report_id, resource_type: 'report' },
      {
        onSuccess: () =>
          showMessage({
            type: MessageType.Toast,
            level: MessageLevel.Success,
            title: p.votes.my_vote === side ? t('Removed') : side === 1 ? t('Thanks for confirming') : t('Feedback sent'),
          }),
        onError: undo,
      },
    );
  };
  const mine = p.votes.my_vote;

  return (
    <PostCard label={title} className="border-[rgba(136,122,71,0.5)] md:p-5">
      <PostHeader item={item} action={t('reported a trash point')} />
      <div className="space-y-1">
        <h2 className="font-display-4 font-semibold leading-tight text-black">
          {detail ? (
            title
          ) : (
            <Link href={href} className="hover:underline focus-visible:underline">
              {title}
            </Link>
          )}
        </h2>
        {item.location?.address && (
          <div className="flex items-center gap-2 font-display-1 text-foreground-tertiary">
            <HiMapPin size={14} aria-hidden />
            <p>{item.location.address}</p>
          </div>
        )}
      </div>
      {detail ? (
        <RichTextContent value={display.description(p)} className="font-display-2 leading-relaxed text-foreground-secondary" />
      ) : (
        description && <p className="line-clamp-3 font-display-2 leading-relaxed text-foreground-secondary">{description}</p>
      )}
      {detail?.ai_recommendation && <AiRecommendation markdown={detail.ai_recommendation} />}
      <PhotoGrid images={p.images} title={title} href={href} all={!!detail} />
      <Facts p={p} handledBy={detail?.handled_by} />
      {(listMode || detail) && <StatusTag status={p.status} />}
      {p.checking && <p className="text-sm text-foreground-tertiary">{t('The system is checking the photos and the location')}</p>}
      {p.rejected ? (
        <p className="text-sm text-red-700">
          {t('This report was not accepted.')}{' '}
          <Link href={`/incidents/${p.report_id}?tab=moderation`} className="underline">
            {t('See why')}
          </Link>
        </p>
      ) : (
        <Steps step={p.step} />
      )}
      {!p.is_mine && p.step === 2 && (
        <p className="text-xs text-foreground-tertiary">
          <Trans i18nKey="{{n}} people also saw it" values={{ n: p.votes.upvote_count }} components={{ b: <b className="font-semibold" /> }} />
        </p>
      )}
      <div className="flex flex-wrap items-center gap-1 border-t border-[rgba(136,122,71,0.2)] pt-2">
        {!p.is_mine && p.step === 2 && (
          <>
            <ActionButton
              pressed={mine === 1}
              disabled={upPending || downPending}
              onClick={() => vote(1)}
              icon={mine === 1 ? <TbEyeFilled className="size-5" aria-hidden /> : <TbEye className="size-5" aria-hidden />}
            >
              {t('I saw it too')}
            </ActionButton>
            <ActionButton
              pressed={mine === -1}
              disabled={upPending || downPending}
              onClick={() => vote(-1)}
              label={t('Not trash here')}
              icon={
                mine === -1 ? <TbThumbDownFilled className="size-5" aria-hidden /> : <TbThumbDown className="size-5" aria-hidden />
              }
            >
              {p.votes.downvote_count > 0 ? p.votes.downvote_count : null}
            </ActionButton>
          </>
        )}
        <SaveButton item={item} saved={p.saved} resourceType="report" />
        <ShareButton path={href} />
      </div>
    </PostCard>
  );
}
