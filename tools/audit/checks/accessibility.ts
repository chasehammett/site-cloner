// WCAG 2.2 AA problems that can be detected automatically. Passing these does
// not make a site accessible; failing them reliably means it is not.

import { contrastRatio, effectiveBackground, parseColor, requiredRatio, toHex } from "../contrast.ts";
import { issue, type Issue, type PageFacts } from "../types.ts";

export function accessibilityChecks(f: PageFacts): Issue[] {
  const out: Issue[] = [];
  const page = new URL(f.url).pathname;

  const noAlt = f.images.filter((i) => i.alt === null && !i.decorative && i.renderedW > 1);
  if (noAlt.length) {
    out.push(issue({ id: "a11y/img-alt", category: "Accessibility", severity: "high", fixWhere: "rebuild",
      title: "Images without alt text", detail: "Screen readers announce the file name or skip the image entirely (WCAG 1.1.1).",
      fix: "Describe informative images in alt; use alt=\"\" for purely decorative ones." }, noAlt.map((i) => `${page}: ${short(i.src)}`)));
  }

  const unnamedLinks = f.links.filter((l) => !l.name.trim());
  if (unnamedLinks.length) {
    out.push(issue({ id: "a11y/link-name", category: "Accessibility", severity: "high", fixWhere: "rebuild",
      title: "Links with no accessible name", detail: "Screen reader users hear only \"link\" with no destination (WCAG 2.4.4).",
      fix: "Give icon-only links an aria-label, or visible text." }, unnamedLinks.map((l) => `${page}: ${l.rawHref}`)));
  }

  const unnamedButtons = f.controls.filter((c) => c.tag === "button" && !c.name.trim());
  if (unnamedButtons.length) {
    out.push(issue({ id: "a11y/button-name", category: "Accessibility", severity: "high", fixWhere: "rebuild",
      title: "Buttons with no accessible name", detail: "Icon buttons without a label are unusable with a screen reader (WCAG 4.1.2).",
      fix: "Add aria-label to icon-only buttons." }, unnamedButtons.map((b) => `${page}: ${b.label}`)));
  }

  const unlabelled = f.fields.filter((x) => !x.labelled);
  if (unlabelled.length) {
    out.push(issue({ id: "a11y/field-label", category: "Accessibility", severity: "high", fixWhere: "rebuild",
      title: "Form fields without labels", detail: "Placeholder text is not a label; it disappears while typing and is often not announced (WCAG 1.3.1, 3.3.2).",
      fix: "Associate a <label> with every field." }, unlabelled.map((x) => `${page}: ${x.label}`)));
  }

  const lowContrast: { text: string; ratio: number; need: number; severe: boolean }[] = [];
  for (const t of f.textSamples) {
    const fg = parseColor(t.color);
    if (!fg || !t.layers) continue;
    const bg = effectiveBackground(t.layers);
    const ratio = contrastRatio(fg, bg);
    const need = requiredRatio(t.fontSize, t.fontWeight);
    if (ratio < need) {
      lowContrast.push({ text: `${page}: "${t.text}" ${toHex(fg)} on ${toHex(bg)} = ${ratio.toFixed(2)}:1 (needs ${need}:1)`, ratio, need, severe: ratio < 3 });
    }
  }
  if (lowContrast.length) {
    lowContrast.sort((a, b) => a.ratio - b.ratio);
    out.push(issue({ id: "a11y/contrast", category: "Accessibility", severity: lowContrast.some((c) => c.severe) ? "high" : "medium", fixWhere: "rebuild",
      title: "Text with too little contrast", detail: "Low-contrast text is hard to read in sunlight and for people with low vision (WCAG 1.4.3).",
      fix: "Darken the text or lighten the background until each pair meets the ratio shown. Keep the brand hue; adjust lightness." },
    lowContrast.map((c) => c.text)));
  }

  if (f.viewport === "mobile") {
    const small = f.controls.filter((c) => !c.inline && c.w > 0 && c.h > 0 && (c.w < 24 || c.h < 24));
    if (small.length) {
      out.push(issue({ id: "a11y/target-size", category: "Accessibility", severity: "medium", fixWhere: "rebuild",
        title: "Tap targets smaller than 24x24px on mobile", detail: "Small targets cause mis-taps (WCAG 2.5.8).",
        fix: "Give controls at least 24x24px of hit area (44x44 is comfortable) with padding, not bigger text." },
      small.map((c) => `${page}: ${c.label} is ${c.w}x${c.h}`)));
    }
  }

  const vp = f.meta.viewport.toLowerCase().replace(/\s/g, "");
  const maxScale = /maximum-scale=([\d.]+)/.exec(vp);
  if (vp.includes("user-scalable=no") || vp.includes("user-scalable=0") || (maxScale && Number(maxScale[1]) < 2)) {
    out.push(issue({ id: "a11y/zoom-disabled", category: "Accessibility", severity: "high", fixWhere: "rebuild",
      title: "Pinch zoom is disabled", detail: `The viewport meta "${f.meta.viewport}" stops people from zooming in (WCAG 1.4.4).`,
      fix: "Use width=device-width, initial-scale=1 with no maximum-scale or user-scalable." }, [page]));
  }

  if (!f.meta.lang) {
    out.push(issue({ id: "a11y/lang-missing", category: "Accessibility", severity: "medium", fixWhere: "rebuild",
      title: "Page language not declared", detail: "Screen readers guess the pronunciation language (WCAG 3.1.1).",
      fix: "Set <html lang=\"en\"> (or the right language)." }, [page]));
  }

  if (f.duplicateIds.length) {
    out.push(issue({ id: "a11y/duplicate-ids", category: "Accessibility", severity: "low", fixWhere: "rebuild",
      title: "Duplicate element ids", detail: "Labels, aria references and in-page links can point at the wrong element.",
      fix: "Make every id unique." }, f.duplicateIds.map((id) => `${page}: #${id}`)));
  }
  return out;
}

function short(url: string): string {
  try {
    const u = new URL(url);
    return u.pathname.split("/").pop() || u.href;
  } catch {
    return url.slice(0, 80);
  }
}
