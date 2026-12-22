import { useTranslation } from 'react-i18next';
import { TbAlertTriangle, TbMapPin, TbPhoneCall } from 'react-icons/tb';

import type { FeedItemOf } from '@/apis/feed/models/feed';
import { useRespondSos } from '@/apis/sos/respondSos';
import { Button } from '@/components/client/shared/Button';
import { googleDirectionsUrl } from '@/libs/geo';
import { Link } from '@/libs/router';
import { formatDistance, relativeTime } from '../../_services/feed.service';
import { PostCard } from './PostShell';

const TYPE_LABEL = { manpower: 'People needed', hazard: 'Hazardous waste', medical: 'Medical' } as const;
const ROLE_LABEL = {
  leader: 'Shift leader at {{place}}',
  manager: 'Campaign manager at {{place}}',
  volunteer: 'Volunteer at {{place}}',
  resident: 'Resident near {{place}}',
} as const;

/** An open SOS within 3 km, pinned at the top (spec 4.1). */
export function SosPost({ item }: { item: FeedItemOf<'sos'> }) {
  const { t, i18n } = useTranslation();
  const p = item.payload;
  const { mutate: respond, isPending } = useRespondSos();
  const distance = formatDistance(item.distance_m, i18n.language);
  const place = p.meeting_point_name ?? p.campaign_title;
  const who = p.reporter
    ? p.reporter.name
    : p.reporter_role
      ? t(ROLE_LABEL[p.reporter_role], { place })
      : place;
  const call115 = p.type === 'medical';
  const lat = item.location?.latitude;
  const lng = item.location?.longitude;

  return (
    <PostCard label={t('SOS')} className="border-2 border-orange-500 bg-orange-50/90">
      <p className="flex items-center gap-2 text-sm font-semibold text-orange-700">
        <TbAlertTriangle className="size-5" aria-hidden />
        {distance
          ? t('SOS, {{type}}, {{distance}} from you', { type: t(TYPE_LABEL[p.type]), distance })
          : t('SOS, {{type}}', { type: t(TYPE_LABEL[p.type]) })}
      </p>
      <p className="text-sm">
        <span className="font-semibold">{who}</span>
        {p.phone && <span className="text-foreground-tertiary"> · {p.phone}</span>}
        <span className="text-foreground-tertiary"> · {relativeTime(item.created_at, i18n.language)}</span>
      </p>
      {p.description && <p className="text-sm">{p.description}</p>}
      <p className="text-xs text-foreground-tertiary">
        {t('{{n}} people on the way', { n: p.on_the_way_count })}
        {p.people_needed ? ` · ${t('{{n}} needed', { n: p.people_needed })}` : ''}
      </p>
      {p.type === 'hazard' && (
        <p role="note" className="rounded-lg bg-red-100 p-2 text-sm font-semibold text-red-800">
          {t('Do not touch it')}
        </p>
      )}
      {p.my_response === 'on_the_way' && (
        <p className="text-sm font-semibold text-orange-700">
          {distance ? t('You are on the way, {{distance}} to go', { distance }) : t('You are on the way')}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {call115 && (
          <a
            href="tel:115"
            className="btn-brown btn-medium inline-flex items-center gap-1.5 !bg-red-600 !text-white"
          >
            <TbPhoneCall aria-hidden /> {t('Call 115')}
          </a>
        )}
        {p.type !== 'hazard' && p.can_respond && (
          <Button type="button" size="medium" variant="brown" isLoading={isPending} onClick={() => respond(p.sos_id)}>
            {t("I'm coming to help")}
          </Button>
        )}
        {lat != null && lng != null && (
          <a
            href={googleDirectionsUrl(lat, lng)}
            target="_blank"
            rel="noreferrer"
            className="btn-outlined-brown btn-medium inline-flex items-center gap-1.5"
          >
            <TbMapPin aria-hidden /> {t('Directions')}
          </a>
        )}
        <Link href={`/sos/${p.sos_id}`} className="self-center text-sm text-button-accent underline">
          {t('Details')}
        </Link>
      </div>
    </PostCard>
  );
}
