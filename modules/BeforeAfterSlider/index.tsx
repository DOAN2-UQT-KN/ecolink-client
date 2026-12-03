import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { TbArrowsHorizontal, TbChevronLeft, TbChevronRight } from 'react-icons/tb';

import AppImage from '@/components/ui/AppImage';
import { cn } from '@/libs/utils';

export interface BeforeAfterPair {
  before: string;
  after: string;
  /** Shown under the photos when there are several pairs, e.g. the waste point's title. */
  label?: string | null;
}

const STEP = 5;
const HINT_FRAMES = [38, 62, 50];

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Drag to compare a photo before and after (mouse, touch, arrow keys). `hint` wiggles the handle
 * once to show it moves; never with "reduce motion".
 */
export function BeforeAfterSlider({
  pairs,
  hint = false,
  className,
}: {
  pairs: BeforeAfterPair[];
  hint?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const [pos, setPos] = useState(50);
  const [index, setIndex] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  useEffect(() => {
    if (!hint || reducedMotion()) return;
    const timers = HINT_FRAMES.map((value, i) => window.setTimeout(() => setPos(value), 600 + i * 350));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [hint]);

  if (pairs.length === 0) return null;
  const pair = pairs[Math.min(index, pairs.length - 1)];

  const moveTo = (clientX: number) => {
    const box = boxRef.current?.getBoundingClientRect();
    if (!box || box.width === 0) return;
    setPos(Math.min(100, Math.max(0, ((clientX - box.left) / box.width) * 100)));
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    moveTo(e.clientX);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) moveTo(e.clientX);
  };
  const stop = () => {
    dragging.current = false;
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const next =
      e.key === 'ArrowLeft' ? pos - STEP : e.key === 'ArrowRight' ? pos + STEP : e.key === 'Home' ? 0 : e.key === 'End' ? 100 : null;
    if (next == null) return;
    e.preventDefault();
    setPos(Math.min(100, Math.max(0, next)));
  };

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div
        ref={boxRef}
        className="relative aspect-[4/3] w-full touch-none select-none overflow-hidden rounded-lg bg-zinc-100"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stop}
        onPointerCancel={stop}
      >
        <AppImage fill src={pair.after} alt={t('After')} className="object-cover" draggable={false} />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <AppImage fill src={pair.before} alt={t('Before')} className="object-cover" draggable={false} />
        </div>
        <span className="absolute left-2 top-2 rounded bg-black/60 px-2 py-0.5 text-xs font-medium text-white">
          {t('Before')}
        </span>
        <span className="absolute right-2 top-2 rounded bg-black/60 px-2 py-0.5 text-xs font-medium text-white">
          {t('After')}
        </span>
        <div
          role="slider"
          tabIndex={0}
          aria-label={t('Drag to compare before and after')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos)}
          onKeyDown={onKeyDown}
          className="absolute inset-y-0 w-1 -translate-x-1/2 cursor-ew-resize bg-white shadow outline-none focus-visible:ring-4 focus-visible:ring-[#9cab84] motion-safe:transition-[left] motion-safe:duration-300"
          style={{ left: `${pos}%` }}
        >
          <span className="absolute left-1/2 top-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-button-accent shadow">
            <TbArrowsHorizontal className="size-4" aria-hidden />
          </span>
        </div>
      </div>
      {pairs.length > 1 && (
        <div className="flex items-center justify-between gap-2 text-xs text-foreground-tertiary">
          <button
            type="button"
            className="rounded p-1 hover:bg-black/5 disabled:opacity-40"
            onClick={() => setIndex((i) => i - 1)}
            disabled={index === 0}
            aria-label={t('Previous photo pair')}
          >
            <TbChevronLeft className="size-4" aria-hidden />
          </button>
          <span className="truncate">
            {index + 1}/{pairs.length}
            {pair.label ? ` · ${pair.label}` : ''}
          </span>
          <button
            type="button"
            className="rounded p-1 hover:bg-black/5 disabled:opacity-40"
            onClick={() => setIndex((i) => i + 1)}
            disabled={index >= pairs.length - 1}
            aria-label={t('Next photo pair')}
          >
            <TbChevronRight className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
