// WCAG 2.x contrast math: parse CSS colors, composite translucent layers,
// and compute the contrast ratio between text and its background.

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** Parses the rgb()/rgba() strings browsers return from getComputedStyle. */
export function parseColor(css: string): Rgba | null {
  const m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)/i.exec(css);
  if (!m) return null;
  let a = m[4] === undefined ? 1 : parseFloat(m[4]);
  if (m[4]?.endsWith("%")) a /= 100;
  return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a };
}

/** Paint `top` over an opaque `bottom`. */
export function over(top: Rgba, bottom: Rgba): Rgba {
  const a = top.a;
  return { r: top.r * a + bottom.r * (1 - a), g: top.g * a + bottom.g * (1 - a), b: top.b * a + bottom.b * (1 - a), a: 1 };
}

/**
 * Effective background behind text. `layers` run from the text's element
 * outward; the page canvas behind everything is white.
 */
export function effectiveBackground(layers: string[]): Rgba {
  let color: Rgba = { r: 255, g: 255, b: 255, a: 1 };
  for (const css of [...layers].reverse()) {
    const c = parseColor(css);
    if (c && c.a > 0) color = over(c, color);
  }
  return color;
}

function luminance(c: Rgba): number {
  const ch = (v: number): number => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(c.r) + 0.7152 * ch(c.g) + 0.0722 * ch(c.b);
}

export function contrastRatio(fg: Rgba, bg: Rgba): number {
  const text = fg.a < 1 ? over(fg, bg) : fg;
  const [hi, lo] = [luminance(text), luminance(bg)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** WCAG large text: at least 24px, or at least 18.66px and bold. */
export function isLargeText(fontSizePx: number, fontWeight: number): boolean {
  return fontSizePx >= 24 || (fontSizePx >= 18.66 && fontWeight >= 700);
}

/** Minimum AA ratio for this text. */
export function requiredRatio(fontSizePx: number, fontWeight: number): number {
  return isLargeText(fontSizePx, fontWeight) ? 3 : 4.5;
}

export function toHex(c: Rgba): string {
  const h = (v: number): string => Math.round(v).toString(16).padStart(2, "0");
  return `#${h(c.r)}${h(c.g)}${h(c.b)}`;
}
