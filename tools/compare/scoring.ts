// Scoring rules for compare: how pixel drift and height errors become a
// grade, and how per-row drift becomes named regions an agent can act on.

export interface Region {
  y0: number;
  y1: number;
  ratio: number; // mismatch inside the region
}

/**
 * Merge consecutive bands whose mismatch exceeds `minRatio` into regions.
 * `bands[i]` is the mismatch ratio of rows [i*bandHeight, (i+1)*bandHeight).
 */
export function bandsToRegions(bands: number[], bandHeight: number, minRatio: number): Region[] {
  const regions: Region[] = [];
  let start = -1;
  let sum = 0;
  const close = (end: number): void => {
    regions.push({ y0: start * bandHeight, y1: end * bandHeight, ratio: sum / (end - start) });
    start = -1;
    sum = 0;
  };
  bands.forEach((ratio, i) => {
    if (ratio >= minRatio) {
      if (start < 0) start = i;
      sum += ratio;
    } else if (start >= 0) {
      close(i);
    }
  });
  if (start >= 0) close(bands.length);
  return regions.sort((a, b) => b.ratio * (b.y1 - b.y0) - a.ratio * (a.y1 - a.y0));
}

export interface SectionScore {
  name: string;
  mismatch: number; // pixel mismatch over the overlapping area
  heightDelta: number; // (local - source) / source
}

/**
 * Combined section score (0 = identical, 1 = unrelated). A height error is
 * weighted as heavily as pixel drift because it shifts everything below it.
 */
export function sectionPenalty(s: SectionScore): number {
  return Math.min(1, s.mismatch + Math.min(1, Math.abs(s.heightDelta)));
}

export function rankSections(scores: SectionScore[]): SectionScore[] {
  return [...scores].sort((a, b) => sectionPenalty(b) - sectionPenalty(a));
}

export type Grade = "match" | "close" | "drift" | "broken";

export function grade(penalty: number): Grade {
  if (penalty <= 0.03) return "match";
  if (penalty <= 0.1) return "close";
  if (penalty <= 0.3) return "drift";
  return "broken";
}

