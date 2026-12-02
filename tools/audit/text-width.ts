// Estimate how wide text renders in Arial, which Google uses for search
// results. Google truncates titles and descriptions by pixel width, not by
// character count, so "60 characters" is only a rough proxy.

import { ascii } from "../shared/naming.ts";

/** Arial advance widths (per 1000 em) for printable ASCII 32-126, from Liberation Sans (metric-compatible with Arial). */
const ASCII_WIDTHS = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556,
  556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556,
  556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];

const OTHER: Record<string, number> = { "‘": 222, "’": 222, "“": 333, "”": 333, "–": 556, "—": 1000, "…": 1000, "•": 350, "·": 278, "©": 737, "®": 737, "™": 1000 };

/** Width in pixels of `text` set in Arial at `fontSizePx`. Pure. */
export function arialWidth(text: string, fontSizePx: number): number {
  let units = 0;
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code >= 32 && code <= 126) units += ASCII_WIDTHS[code - 32];
    else if (OTHER[ch] !== undefined) units += OTHER[ch];
    else {
      const base = ascii(ch).charCodeAt(0);
      units += base >= 32 && base <= 126 ? ASCII_WIDTHS[base - 32] : 556;
    }
  }
  return Math.round((units * fontSizePx) / 1000);
}

/**
 * Approximate truncation points in Google results. Google publishes no
 * numbers ("no limit ... truncated as needed, typically to fit the device
 * width"); these are the widely used estimates from SERP studies.
 */
export const SERP = {
  title: { fontPx: 20, maxPx: 600 },
  description: { fontPx: 13, desktopPx: 920, mobilePx: 680 },
};
