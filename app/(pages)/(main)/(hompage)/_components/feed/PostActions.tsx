import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { TbBookmark, TbBookmarkFilled, TbShare3 } from 'react-icons/tb';

import { useSaveResource } from '@/apis/saved-resource/saveResource';
import { cn } from '@/libs/utils';
import showMessage, { MessageLevel, MessageType } from '@/utils/showMessage';
import { copyLink, patchFeedItem } from '../../_services/feed.service';
import type { IFeedItem } from '@/apis/feed/models/feed';

export function ActionButton({
  pressed,
  onClick,
  icon,
  children,
  disabled,
  label,
}: {
  pressed?: boolean;
  onClick: () => void;
  icon: ReactNode;
  children?: ReactNode;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-foreground-secondary hover:bg-[#c5d89d]/30 disabled:opacity-50',
        pressed && 'text-[#665814]',
      )}
    >
      {icon}
      {children}
    </button>
  );
}

/** "Lưu" with an optimistic toggle; undone when the request fails. */
export function SaveButton({ item, saved, resourceType }: { item: IFeedItem; saved: boolean; resourceType: 'report' | 'campaign' }) {
  const { t } = useTranslation();
  const { mutate, isPending } = useSaveResource();
  const onClick = () => {
    const undo = patchFeedItem(item.id, (i) => ({ ...i, payload: { ...i.payload, saved: !saved } }) as IFeedItem);
    mutate(
      { resource_id: item.entity_id, resource_type: resourceType },
      {
        onSuccess: () =>
          showMessage({ type: MessageType.Toast, level: MessageLevel.Success, title: saved ? t('Removed from saved') : t('Saved') }),
        onError: undo,
      },
    );
  };
  return (
    <ActionButton
      pressed={saved}
      disabled={isPending}
      onClick={onClick}
      icon={saved ? <TbBookmarkFilled className="size-5" aria-hidden /> : <TbBookmark className="size-5" aria-hidden />}
    >
      {t('Save')}
    </ActionButton>
  );
}

/** v1 sharing: copy the link of the detail page. */
export function ShareButton({ path }: { path: string }) {
  const { t } = useTranslation();
  const onClick = async () => {
    const ok = await copyLink(path);
    showMessage({
      type: MessageType.Toast,
      level: ok ? MessageLevel.Success : MessageLevel.Error,
      title: ok ? t('Link copied') : t('Could not copy the link'),
    });
  };
  return (
    <ActionButton onClick={() => void onClick()} icon={<TbShare3 className="size-5" aria-hidden />}>
      {t('Share')}
    </ActionButton>
  );
}
