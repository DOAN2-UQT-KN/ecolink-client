import type { ReactNode } from 'react';

import AppImage from '@/components/ui/AppImage';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/libs/utils';

export type PlaceCardState = {
  id: string;
  /** Number shared with the place's marker on the map. */
  number: number;
  /** Part of the campaign. */
  picked: boolean;
  hovered: boolean;
  /** Last one clicked, brought forward. */
  selected: boolean;
  onHover: (hovered: boolean) => void;
  onSelect: () => void;
};

type PlaceCardProps = PlaceCardState & {
  photo?: string;
  isPhotoLoading?: boolean;
  /** Shown when there is no photo. */
  placeholder: ReactNode;
  title: string;
  /** Short facts joined on one line; empty ones are left out. */
  facts: (string | null | undefined | false)[];
  description?: string;
  pills: ReactNode;
  action: ReactNode;
};

/** One place of the meeting-point picker: an area or a waste point. */
export function PlaceCard({
  id,
  number,
  picked,
  hovered,
  selected,
  onHover,
  onSelect,
  photo,
  isPhotoLoading,
  placeholder,
  title,
  facts,
  description,
  pills,
  action,
}: PlaceCardProps) {
  return (
    <li
      id={id}
      onClick={onSelect}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className={cn(
        'flex cursor-pointer gap-3 rounded-[10px] border bg-white p-3 transition-[transform,box-shadow,border-color] duration-200 motion-reduce:transition-none',
        picked || hovered || selected ? 'border-button-accent' : 'border-[rgba(136,122,71,0.3)]',
        picked && 'ring-2 ring-button-accent/35',
        selected && 'relative z-10 scale-[1.02] bg-button-accent/5 shadow-lg',
      )}
    >
      <div className="relative size-16 shrink-0 sm:size-24 overflow-hidden rounded-[8px] bg-button-accent/10">
        {isPhotoLoading ? (
          <Skeleton className="size-full" />
        ) : photo ? (
          <AppImage fill src={photo} alt="" loading="lazy" className="object-cover" />
        ) : (
          <span
            aria-hidden
            className="flex size-full items-center justify-center text-foreground-tertiary"
          >
            {placeholder}
          </span>
        )}
        <span className="absolute left-1 top-1 flex size-6 items-center justify-center rounded-full border-2 border-white bg-button-accent text-xs font-semibold text-white">
          {number}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        {/* A button so the card can also be selected from the keyboard; its click bubbles to the card. */}
        <button
          type="button"
          aria-pressed={selected}
          title={title}
          className="line-clamp-2 cursor-pointer text-left text-sm font-semibold leading-snug text-foreground"
        >
          {title}
        </button>
        <p className="text-xs text-foreground-secondary">{facts.filter(Boolean).join(' · ')}</p>
        {description && <p className="text-xs text-foreground-secondary">{description}</p>}
        <div className="flex flex-wrap gap-1.5">{pills}</div>
        {action}
      </div>
    </li>
  );
}
