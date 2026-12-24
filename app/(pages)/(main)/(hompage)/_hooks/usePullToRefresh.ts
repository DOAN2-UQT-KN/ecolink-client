import { useEffect, useRef } from 'react';

const PULL_PX = 80;

/** Pulling down from the very top of the page calls `onRefresh` (touch only). */
export function usePullToRefresh(onRefresh: () => void) {
  // Latest callback without re-binding the listeners on every render.
  const callback = useRef(onRefresh);
  useEffect(() => {
    callback.current = onRefresh;
  });
  useEffect(() => {
    let startY: number | null = null;
    const onStart = (e: TouchEvent) => {
      startY = window.scrollY <= 0 ? e.touches[0].clientY : null;
    };
    const onEnd = (e: TouchEvent) => {
      if (startY != null && e.changedTouches[0].clientY - startY > PULL_PX) callback.current();
      startY = null;
    };
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchend', onEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchend', onEnd);
    };
  }, []);
}
