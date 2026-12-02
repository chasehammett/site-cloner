"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Progress (0 to 1) through a pinned track: 0 when the sticky stage locks in
 * place, 1 when it is about to scroll away. `stage` is the sticky child.
 */
export function useScrollProgress(track: RefObject<HTMLElement | null>, stage: RefObject<HTMLElement | null>): number {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const measure = (): void => {
      frame = 0;
      const t = track.current;
      const s = stage.current;
      if (!t || !s) return;
      const stickyTop = parseFloat(getComputedStyle(s).top) || 0;
      const start = t.getBoundingClientRect().top + window.scrollY - stickyTop;
      const range = t.offsetHeight - s.offsetHeight;
      setProgress(range > 0 ? Math.min(1, Math.max(0, (window.scrollY - start) / range)) : 0);
    };
    const schedule = (): void => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [track, stage]);

  return progress;
}
