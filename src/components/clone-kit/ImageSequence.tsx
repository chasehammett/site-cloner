"use client";

import { useEffect, useRef, useState } from "react";

export interface SequenceSource {
  /** Folder with frame-001.webp, frame-002.webp, ... (the brief's sequence path). */
  path: string;
  frames: number;
  format?: string;
  /** Media query this source is for, e.g. "(max-width: 800px)". Omit for the default. */
  media?: string;
}

export interface ImageSequenceProps {
  sources: SequenceSource[];
  /** 0 to 1; usually the progress from PinnedScenes. */
  progress: number;
  width: number;
  height: number;
  className?: string;
}

const frameUrl = (s: SequenceSource, i: number): string => `${s.path}/frame-${String(i + 1).padStart(3, "0")}.${s.format ?? "webp"}`;

/**
 * Scroll-scrubbed animation: draws frame round(progress * (frames - 1)) of a
 * captured image sequence onto a canvas. Frames preload in the background;
 * until a frame arrives the nearest loaded one is shown.
 */
export function ImageSequence({ sources, progress, width, height, className }: ImageSequenceProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // No source until the media query is known, so only one set of frames is ever downloaded.
  const [source, setSource] = useState<SequenceSource | null>(null);
  const images = useRef<HTMLImageElement[]>([]);

  // Pick the source whose media query matches.
  useEffect(() => {
    const pick = (): void => setSource(sources.find((s) => s.media && window.matchMedia(s.media).matches) ?? sources.find((s) => !s.media) ?? sources[0]);
    pick();
    window.addEventListener("resize", pick);
    return () => window.removeEventListener("resize", pick);
  }, [sources]);

  // Preload frames for the chosen source.
  useEffect(() => {
    if (!source) return;
    images.current = Array.from({ length: source.frames }, (_, i) => {
      const img = new Image();
      img.decoding = "async";
      img.src = frameUrl(source, i);
      return img;
    });
  }, [source]);

  // Draw the frame for the current progress.
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !source) return;
    const target = Math.round(Math.min(1, Math.max(0, progress)) * (source.frames - 1));
    const draw = (): void => {
      for (let d = 0; d < source.frames; d++) {
        for (const i of [target - d, target + d]) {
          const img = images.current[i];
          if (img?.complete && img.naturalWidth) {
            ctx.clearRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            return;
          }
        }
      }
    };
    const img = images.current[target];
    if (img && !img.complete) img.addEventListener("load", draw, { once: true });
    draw();
  }, [progress, source, width, height]);

  return <canvas ref={canvas} width={width} height={height} className={className} aria-hidden="true" />;
}
