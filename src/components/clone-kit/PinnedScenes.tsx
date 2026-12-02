"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { activeScene, curveAt, type Curve } from "./scene-math";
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
  /** Optional opacity curve per scene (the brief's "Scene opacity curves"), for sources that crossfade with scroll. */
  curves?: Curve[];
  curvesByMedia?: Record<string, Curve[]>;
  /** Passed to the track element, e.g. data-clone-section. */
  trackProps?: Record<string, string>;
  className?: string;
  stageClassName?: string;
  /**
   * Render the stage. `opacity(i)` is scene i's opacity from the curves
   * (1 for the active scene and 0 for the rest when no curves are given).
   */
  children: (state: { active: number; progress: number; opacity: (scene: number) => number }) => ReactNode;
}


/**
 * A sticky stage inside a tall track. As the visitor scrolls the track, the
 * stage stays put and `children` re-renders with the active scene. Progress
 * is also exposed as the CSS variable --progress on the stage.
 */
export function PinnedScenes({ trackHeight, stickyTop = "0px", stageHeight, boundaries, boundariesByMedia, curves, curvesByMedia, trackProps, className, stageClassName, children }: PinnedScenesProps) {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const progress = useScrollProgress(track, stage);
  const [current, setCurrent] = useState(boundaries);
  const [currentCurves, setCurrentCurves] = useState(curves);

  useEffect(() => {
    const pick = (): void => {
      const b = Object.keys(boundariesByMedia ?? {}).find((q) => window.matchMedia(q).matches);
      setCurrent(b ? boundariesByMedia![b] : boundaries);
      const c = Object.keys(curvesByMedia ?? {}).find((q) => window.matchMedia(q).matches);
      setCurrentCurves(c ? curvesByMedia![c] : curves);
    };
    pick();
    window.addEventListener("resize", pick);
    return () => window.removeEventListener("resize", pick);
  }, [boundaries, boundariesByMedia, curves, curvesByMedia]);

  const active = activeScene(progress, current);
  const opacity = (scene: number): number => {
    const curve = currentCurves?.[scene];
    return curve ? curveAt(curve, progress) : scene === active ? 1 : 0;
  };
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
        {children({ active, progress, opacity })}
      </div>
    </section>
  );
}
