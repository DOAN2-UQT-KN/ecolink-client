import { useTranslation } from 'react-i18next';
import { TbGift } from 'react-icons/tb';

import type { IFeedItem } from '@/apis/feed/models/feed';
import { useGetPoints } from '@/apis/points/getPoints';
import { Link } from '@/libs/router';
import { hhmm } from '@/utils/campaignLabels';
import { formattedDate } from '@/utils/formattedDate';
import { SIDE_LABEL_CLASS, SIDE_PANEL_CLASS } from './sidePanel';

const NEAR_M = 5000;

function Section({ title, children, first }: { title: string; children: React.ReactNode; first?: boolean }) {
  return (
    <section className={first ? 'flex flex-col gap-2' : 'flex flex-col gap-2 border-t border-dashed border-[rgba(136,122,71,0.5)] pt-4'}>
      <h2 className={SIDE_LABEL_CLASS}>{title}</h2>
      {children}
    </section>
  );
}

/**
 * Right column from 1180 px: green points wallet, my next shifts, nearby shifts short of people.
 * Shifts come from the campaign posts already loaded (no extra request).
 */
export function FeedRightRail({ items }: { items: IFeedItem[] }) {
  const { t, i18n } = useTranslation();
  const { data: points } = useGetPoints({});
  const wallet = points?.data;
  const campaigns = items.filter((i): i is Extract<IFeedItem, { type: 'campaign' }> => i.type === 'campaign');
  const shifts = campaigns.flatMap((c) => c.payload.shifts.map((s) => ({ c, s })));
  const mine = shifts.filter(({ s }) => s.registered_by_me && !s.started).slice(0, 3);
  const short = shifts
    .filter(({ c, s }) => s.short_by > 0 && !s.started && !s.registered_by_me && (c.distance_m ?? Infinity) <= NEAR_M)
    .slice(0, 3);
  const when = (iso: string) =>
    `${new Intl.DateTimeFormat(i18n.language, { weekday: 'short', day: '2-digit', month: '2-digit' }).format(new Date(iso))} ${hhmm(iso)}`;

  return (
    <aside className={`${SIDE_PANEL_CLASS} sticky top-[72px] hidden min-[1180px]:flex`}>
      <Section first title={t('Green points wallet')}>
        <p className="flex items-baseline gap-1.5">
          <span className="font-display-7 font-semibold text-button-accent">{wallet?.balance ?? '–'}</span>
          <span className="text-sm text-foreground-tertiary">{t('points')}</span>
        </p>
        {wallet && wallet.expiringSoon.amount > 0 && (
          <p className="text-xs text-orange-700">
            {t('{{n}} points expire on {{date}}', {
              n: wallet.expiringSoon.amount,
              date: wallet.expiringSoon.earliestAt ? formattedDate(wallet.expiringSoon.earliestAt) : '',
            })}
          </p>
        )}
        <Link
          href="/gifts"
          className="btn-outlined-brown btn-medium inline-flex w-full items-center justify-center gap-2 border-2 border-dashed transition-all hover:border-primary hover:text-primary"
        >
          <TbGift size={16} aria-hidden />
          {t('Redeem gifts')}
        </Link>
      </Section>
      {mine.length > 0 && (
        <Section title={t('My next shifts')}>
          <ul className="flex flex-col gap-2 text-sm">
            {mine.map(({ c, s }) => (
              <li key={s.id} className="flex flex-col">
                <span className="font-medium">{c.payload.title}</span>
                <span className="text-xs text-foreground-tertiary">
                  {when(s.gather_at ?? s.start_at)} · {s.meeting_point_name}
                </span>
                <Link href={`/campaigns/${c.payload.campaign_id}/shifts/${s.id}`} className="text-xs text-button-accent underline">
                  {t('Scan to check in')}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {short.length > 0 && (
        <Section title={t('Near you, short of people')}>
          <ul className="flex flex-col gap-2 text-sm">
            {short.map(({ c, s }) => (
              <li key={s.id}>
                <Link href={`/campaigns/${c.payload.campaign_id}`} className="flex flex-col hover:underline">
                  <span className="font-medium">{c.payload.title}</span>
                  <span className="text-xs text-orange-700">
                    {when(s.start_at)} · {t('{{n}} more needed', { n: s.short_by })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </aside>
  );
}
