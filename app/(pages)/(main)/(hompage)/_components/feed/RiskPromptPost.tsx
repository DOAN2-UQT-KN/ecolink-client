import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TbMapPin } from 'react-icons/tb';

import type { FeedItemOf } from '@/apis/feed/models/feed';
import type { RiskVerdict } from '@/apis/risk-site/models/riskSite';
import { useVoteRiskSite } from '@/apis/risk-site/voteRiskSite';
import { Button } from '@/components/client/shared/Button';
import showMessage, { MessageLevel, MessageType } from '@/utils/showMessage';
import { PostCard } from './PostShell';

/** "{place} có rác không?" for a spot the risk map flagged within 1 km (spec 4.6). */
export function RiskPromptPost({ item }: { item: FeedItemOf<'risk_prompt'> }) {
  const { t } = useTranslation();
  const p = item.payload;
  const [answer, setAnswer] = useState<RiskVerdict | null>(null);
  const [editing, setEditing] = useState(false);
  const { mutate, isPending } = useVoteRiskSite();

  const send = (verdict: RiskVerdict) =>
    mutate(
      { lat: p.latitude, lng: p.longitude, address: p.address, verdict },
      {
        onSuccess: () => {
          setAnswer(verdict);
          setEditing(false);
        },
        onError: () =>
          showMessage({ type: MessageType.Toast, level: MessageLevel.Error, title: t('Could not send your answer') }),
      },
    );

  if (answer && !editing) {
    return (
      <PostCard label={t('Trash risk question')} className="flex-row items-center justify-between gap-2 py-3">
        <p className="text-sm">{t('Thanks, your answer helps the risk map')}</p>
        <button type="button" className="text-sm text-button-accent underline" onClick={() => setEditing(true)}>
          {t('Change answer')}
        </button>
      </PostCard>
    );
  }

  return (
    <PostCard label={t('Trash risk question')}>
      <div className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-[#c5d89d]/40 text-[#665814]">
          <TbMapPin className="size-6" aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 className="font-display-4 font-semibold">{t('Is there trash at {{place}}?', { place: p.address })}</h3>
          <p className="text-xs text-foreground-tertiary">
            {t('The risk map thinks trash is likely here. You are close, so your answer makes it more accurate.')}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" size="medium" variant="brown" isDisabled={isPending} onClick={() => send('yes')}>
          {t('There is trash')}
        </Button>
        <Button type="button" size="medium" variant="outlined-brown" isDisabled={isPending} onClick={() => send('no')}>
          {t('I did not see any')}
        </Button>
      </div>
    </PostCard>
  );
}
