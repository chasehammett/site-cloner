"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useScrollProgress } from "./useScrollProgress";

export interface PinnedScenesProps {
  /** Total track height, e.g. "440vh" (from the brief's "Scroll scenes" table). */
  trackHeight: string;
  /** CSS top of the sticky stage, e.g. "72px" or "var(--header)". */
  stickyTop?: string;
  /** Stage height, e.g. "calc(100vh - 72px)". Defaults to filling the viewport below stickyTop. */
  stageHeight?: string;
  /** Progress values where scene 2, 3, ... take over (the brief's "Scene boundaries"). */
  boundaries: number[];
  /** Different boundaries per breakpoint, first matching media query wins, e.g. {"(max-width: 800px)": [0.303, 0.744]}. */
  boundariesByMedia?: Record<string, number[]>;
  /** Passed to the track element, e.g. data-clone-section. */
  trackProps?: Record<string, string>;
  className?: string;
  stageClassName?: string;
  /** Render the stage for the current scene index and progress (0-1). */
  children: (state: { active: number; progress: number }) => ReactNode;
}

/** Index of the scene on stage at `progress`. */
export function activeScene(progress: number, boundaries: number[]): number {
  let active = 0;
  for (const b of boundaries) if (progress >= b) active++;
  return active;
}

/**
 * A sticky stage inside a tall track. As the visitor scrolls the track, the
 * stage stays put and `children` re-renders with the active scene. Progress
 * is also exposed as the CSS variable --progress on the stage.
 */
export function PinnedScenes({ trackHeight, stickyTop = "0px", stageHeight, boundaries, boundariesByMedia, trackProps, className, stageClassName, children }: PinnedScenesProps) {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const progress = useScrollProgress(track, stage);
  const [current, setCurrent] = useState(boundaries);

  useEffect(() => {
    const queries = Object.keys(boundariesByMedia ?? {});
    const pick = (): void => {
      const match = queries.find((q) => window.matchMedia(q).matches);
      setCurrent(match ? boundariesByMedia![match] : boundaries);
    };
    pick();
    window.addEventListener("resize", pick);
    return () => window.removeEventListener("resize", pick);
  }, [boundaries, boundariesByMedia]);

  const active = activeScene(progress, current);
  const stageStyle = {
    position: "sticky",
    top: stickyTop,
    height: stageHeight ?? `calc(100vh - ${stickyTop})`,
    overflow: "hidden",
    "--progress": progress,
  } as CSSProperties;

  return (
    <section ref={track} className={className} style={{ position: "relative", height: trackHeight }} {...trackProps}>
      <div ref={stage} className={stageClassName} style={stageStyle} data-active-scene={active}>
        {children({ active, progress })}
      </div>
    </section>
  );
}
