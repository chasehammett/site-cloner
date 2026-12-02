// Pure helpers for pinned scroll scenes: turning per-step samples into a
// timeline, and a timeline into scene boundaries for the clone kit.

export interface TimelineSample {
  progress: number; // 0..1 through the pinned range
  label: string; // the most prominent visible heading, "" if none
}

export interface TimelineSegment {
  from: number;
  to: number;
  label: string;
}

const round = (n: number): number => Math.round(n * 1000) / 1000;

/** Collapse samples into segments where the same label is on stage. Pure. */
export function compressTimeline(samples: TimelineSample[]): TimelineSegment[] {
  const out: TimelineSegment[] = [];
  for (const s of samples) {
    const last = out[out.length - 1];
    if (last && last.label === s.label) last.to = s.progress;
    else out.push({ from: s.progress, to: s.progress, label: s.label });
  }
  return out.map((seg) => ({ ...seg, from: round(seg.from), to: round(seg.to) }));
}

/** How many samples to take for a pinned range: about every 4% of the viewport height, within bounds. Pure. */
export function sampleCount(range: number, viewportHeight: number, min = 24, max = 90): number {
  return Math.max(min, Math.min(max, Math.round(range / (viewportHeight * 0.04))));
}

/**
 * Progress values where each scene after the first takes over, for the
 * PinnedScenes component. Gaps between labelled scenes (fades) split at the
 * midpoint; unlabelled segments are not scenes. Pure.
 */
export function sceneBoundaries(timeline: TimelineSegment[]): number[] {
  const labelled = timeline.filter((s) => s.label);
  const out: number[] = [];
  for (let i = 1; i < labelled.length; i++) out.push(round((labelled[i - 1].to + labelled[i].from) / 2));
  return out;
}
