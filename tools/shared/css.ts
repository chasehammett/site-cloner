// Read the facts a rebuild needs out of the source's stylesheets:
// @font-face declarations and media-query breakpoints.

export interface FontFace {
  family: string;
  weight: string;
  style: string;
  display?: string;
  unicodeRange?: string;
  srcs: { url: string; format?: string }[];
}

const unquote = (s: string): string => s.trim().replace(/^['"]|['"]$/g, "");

function descriptor(block: string, name: string): string | undefined {
  const m = new RegExp(`(?:^|[;{\\s])${name}\\s*:\\s*([^;]+)`, "i").exec(block);
  return m ? m[1].trim() : undefined;
}

export function parseFontFaces(css: string, baseUrl: string): FontFace[] {
  const faces: FontFace[] = [];
  const re = /@font-face\s*{([^}]*)}/gi;
  for (let m = re.exec(css); m; m = re.exec(css)) {
    const block = m[1];
    const family = descriptor(block, "font-family");
    const src = descriptor(block, "src");
    if (!family || !src) continue;
    const srcs: FontFace["srcs"] = [];
    const urlRe = /url\(\s*(['"]?)([^'")]+)\1\s*\)(?:\s*format\(\s*['"]?([^'")]+)['"]?\s*\))?/gi;
    for (let u = urlRe.exec(src); u; u = urlRe.exec(src)) {
      if (u[2].startsWith("data:")) continue;
      srcs.push({ url: new URL(u[2], baseUrl).href, format: u[3] });
    }
    faces.push({
      family: unquote(family),
      weight: descriptor(block, "font-weight") ?? "400",
      style: descriptor(block, "font-style") ?? "normal",
      display: descriptor(block, "font-display"),
      unicodeRange: descriptor(block, "unicode-range"),
      srcs,
    });
  }
  return faces;
}

/** Width breakpoints used in media queries, most used first. */
export function parseBreakpoints(css: string): { px: number; count: number }[] {
  const counts = new Map<number, number>();
  const re = /@media[^{]*?\(\s*(?:min|max)-width\s*:\s*([\d.]+)(px|em|rem)\s*\)/gi;
  for (let m = re.exec(css); m; m = re.exec(css)) {
    const value = Number(m[1]) * (m[2] === "px" ? 1 : 16);
    const px = Math.round(value);
    counts.set(px, (counts.get(px) ?? 0) + 1);
  }
  return [...counts.entries()].map(([px, count]) => ({ px, count })).sort((a, b) => b.count - a.count || a.px - b.px);
}

/**
 * @font-face rules pointing at downloaded local files. Faces whose files were
 * not captured are emitted as comments so the gap is visible, not silent.
 */
export function localFontCss(faces: FontFace[], urlToPublic: Map<string, string>): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const f of faces) {
    const key = `${f.family}|${f.weight}|${f.style}|${f.unicodeRange ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const local = f.srcs.map((s) => ({ ...s, path: urlToPublic.get(s.url) })).filter((s) => s.path);
    if (local.length === 0) {
      out.push(`/* NOT CAPTURED: "${f.family}" ${f.weight} ${f.style} from ${f.srcs[0]?.url ?? "unknown"} */`);
      continue;
    }
    const src = local.map((s) => `url("${s.path}")${s.format ? ` format("${s.format}")` : ""}`).join(", ");
    const lines = [
      `  font-family: "${f.family}";`,
      `  src: ${src};`,
      `  font-weight: ${f.weight};`,
      `  font-style: ${f.style};`,
      `  font-display: ${f.display ?? "swap"};`,
    ];
    if (f.unicodeRange) lines.push(`  unicode-range: ${f.unicodeRange};`);
    out.push(`@font-face {\n${lines.join("\n")}\n}`);
  }
  return out.join("\n\n") + "\n";
}

/** True when a unicode-range (or its absence) includes basic Latin text. */
export function coversBasicLatin(range?: string): boolean {
  if (!range) return true;
  return range.split(",").some((part) => {
    const m = /U\+([0-9a-f?]+)/i.exec(part.trim());
    return m ? parseInt(m[1].replace(/\?/g, "0"), 16) <= 0x7f : false;
  });
}
