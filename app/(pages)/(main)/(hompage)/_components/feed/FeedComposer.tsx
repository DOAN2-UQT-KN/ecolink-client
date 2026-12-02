import { useTranslation } from 'react-i18next';
import { TbCamera } from 'react-icons/tb';

import AppImage from '@/components/ui/AppImage';
import { Link } from '@/libs/router';
import useAuthStore from '@/stores/useAuthStore';
import { postCardClass } from './PostShell';

/** "Bạn thấy rác ở đâu?": goes to the report form. */
export function FeedComposer() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  return (
    <div className={`${postCardClass} flex-row items-center gap-3 py-3`}>
      {user?.avatar ? (
        <AppImage src={user.avatar} alt="" className="size-10 shrink-0 rounded-full object-cover" />
      ) : (
        <span aria-hidden className="size-10 shrink-0 rounded-full bg-[#c5d89d]/50" />
      )}
      <Link
        href="/incidents/create"
        className="flex-1 rounded-full border border-[rgba(136,122,71,0.35)] bg-white px-4 py-2 text-left text-sm text-foreground-tertiary hover:bg-[#c5d89d]/15"
      >
        {t('Where did you see trash?')}
      </Link>
      <Link
        href="/incidents/create"
        aria-label={t('Report with a photo')}
        className="grid size-10 place-items-center rounded-full text-[#665814] hover:bg-[#c5d89d]/30"
      >
        <TbCamera className="size-6" aria-hidden />
      </Link>
    </div>
  );
}
