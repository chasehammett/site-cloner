// Hover states: hover each distinct link and button on desktop and record
// what changes (colors, underline, shadow, transform...), how it transitions,
// and whether hovering opens something (a dropdown menu).

import type { Page } from "playwright";
import { styleChanges, type StyleChange } from "./hover-diff.ts";

const PROPS = ["color", "background-color", "border-color", "text-decoration-line", "box-shadow", "transform", "opacity", "filter", "outline-color"] as const;

export interface HoverState {
  label: string; // e.g. <a.btn> "Tell me what you're building"
  y: number; // document position, to place it in a section
  changes: StyleChange[];
  transition: string; // e.g. "background-color 0.2s ease"
  reveals: number; // links that became visible while hovering (menus)
}

interface Candidate {
  index: number;
  label: string;
  y: number;
  before: Record<string, string>;
  transition: string;
}

/** In-page: one candidate per distinct look (tag, classes, colors), marked for hovering. Self-contained. */
function findCandidates(props: readonly string[]): Candidate[] {
  const visible = (el: Element): boolean => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && (typeof el.checkVisibility !== "function" || el.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
  };
  const seen = new Set<string>();
  const out: Candidate[] = [];
  for (const el of document.querySelectorAll("a[href], button, [role=button], summary")) {
    if (!visible(el) || out.length >= 40) continue;
    const cs = getComputedStyle(el);
    const key = `${el.tagName}|${el.className}|${cs.color}|${cs.backgroundColor}|${cs.fontSize}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const index = out.length;
    el.setAttribute("data-cloner-hover", String(index));
    const name = ((el as HTMLElement).innerText || el.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim().slice(0, 40);
    const id = el.classList[0] ? `.${el.classList[0]}` : "";
    out.push({
      index,
      label: `<${el.tagName.toLowerCase()}${id}>${name ? ` "${name}"` : ""}`,
      y: Math.round(el.getBoundingClientRect().top + window.scrollY),
      before: Object.fromEntries(props.map((p) => [p, cs.getPropertyValue(p)])),
      transition: cs.transitionDuration.split(",").every((d) => parseFloat(d) === 0) ? "" : `${cs.transitionProperty} ${cs.transitionDuration} ${cs.transitionTimingFunction}`.slice(0, 120),
    });
  }
  return out;
}

function readStyles([index, props]: [number, readonly string[]]): { styles: Record<string, string>; links: number } {
  const el = document.querySelector(`[data-cloner-hover="${index}"]`);
  const cs = el ? getComputedStyle(el) : null;
  // Count links near the control (its menu container), so page scrolling elsewhere cannot look like a menu opening.
  const scope = el?.closest("nav, header, li, details, [role=menu], [role=menubar]") ?? el?.parentElement ?? document.body;
  const links = [...scope.querySelectorAll("a[href]")].filter((a) => {
    const r = a.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && (typeof a.checkVisibility !== "function" || a.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
  }).length;
  return { styles: cs ? Object.fromEntries(props.map((p) => [p, cs.getPropertyValue(p)])) : {}, links };
}

export async function captureHoverStates(page: Page): Promise<HoverState[]> {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  const candidates = await page.evaluate(findCandidates, PROPS);
  const states: HoverState[] = [];
  for (const c of candidates) {
    const target = page.locator(`[data-cloner-hover="${c.index}"]`);
    // Scroll first and let scroll-linked effects settle, so only the hover changes between readings.
    await target.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => undefined);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(400);
    const base = await page.evaluate(readStyles, [c.index, PROPS] as [number, readonly string[]]);
    const hovered = await target.hover({ timeout: 2000 }).then(() => true, () => false);
    if (!hovered) continue;
    await page.waitForTimeout(400); // let transitions finish
    const after = await page.evaluate(readStyles, [c.index, PROPS] as [number, readonly string[]]);
    const changes = styleChanges(base.styles, after.styles);
    const reveals = Math.max(0, after.links - base.links);
    if (changes.length || reveals) states.push({ label: c.label, y: c.y, changes, transition: c.transition, reveals });
  }
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  return states;
}
