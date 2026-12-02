// `npm run plan`: split a captured page into one work order per section, so
// several builders (people or agents) can work in parallel without touching
// the same files. Each order says which file the builder owns, what to build
// (crops, specs, copy, assets) and how to check it is done.

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { AssetRecord } from "../capture/assets.ts";
import type { PageCapture } from "../capture/capture-page.ts";
import { sceneBoundaries } from "../capture/scene-timeline.ts";
import { bullets, mdTable } from "../shared/markdown.ts";
import { fileSafe } from "../shared/naming.ts";
import type { SectionInfo } from "../shared/page-probes.ts";
import { pagePaths, rel } from "../shared/research-paths.ts";
import { readSiteIndex, type SitePage } from "../shared/site-index.ts";
import { ownedFile, type Target } from "./owned-files.ts";

export type { Target };


interface Stored extends PageCapture {
  assets: AssetRecord[];
}

export async function planSite(site: string, target: Target, onlyPage?: string): Promise<string[]> {
  const index = await readSiteIndex(site);
  const pages = onlyPage ? index.pages.filter((p) => p.page === onlyPage) : index.pages;
  if (!pages.length) throw new Error(`No page "${onlyPage}" in research/${site}/site.json`);
  const written: string[] = [];
  for (const p of pages) written.push(await planPage(site, p, target));
  return written;
}

async function planPage(site: string, sp: SitePage, target: Target): Promise<string> {
  const paths = pagePaths(site, sp.page);
  const c = JSON.parse(await readFile(paths.captureJson, "utf8")) as Stored;
  const assets = new Map(c.assets.map((a) => [a.url, a.publicPath]));
  const local = (u: string): string => assets.get(u) ?? `${u} (not captured)`;
  const desk = c.viewports.find((v) => v.name === "desktop") ?? c.viewports[0];
  const mob = c.viewports.find((v) => v.name === "mobile");
  await rm(paths.sectionBriefs, { recursive: true, force: true });
  await mkdir(paths.sectionBriefs, { recursive: true });

  const rows: unknown[][] = [];
  for (const s of desk.sections) {
    const id = s.name.slice(0, 3);
    const file = ownedFile(target, sp.page, s.name);
    const brief = join(paths.sectionBriefs, `${fileSafe(s.name)}.md`);
    const mobile = mob?.sections.find((m) => m.name.startsWith(id));
    const scenes = c.scenes.filter((sc) => sc.track.trackTop >= s.box.y - 2 && sc.track.trackTop < s.box.y + s.box.h);
    await writeFile(brief, renderSectionBrief({ c, s, mobile, id, file, target, scenes, local, route: sp.route }));
    rows.push([id, s.name.slice(4), `${s.box.h}px`, file, `sections/${fileSafe(s.name)}.md`]);
  }

  const readme = join(paths.sectionBriefs, "README.md");
  await writeFile(readme, [
    `# Build plan: ${c.finalUrl}`, "",
    `Target: **${target === "next" ? "Next.js" : "plain HTML"}**. Route: \`${sp.route}\`.`, "",
    "## Lead builder (do first, alone)", "",
    bullets(target === "next"
      ? ["Paste `fonts.css` and the brief's tokens into `src/app/globals.css`.", "Set metadata in `src/app/layout.tsx`.", `Create the route file and import every section component below in order (\`src/app/${sp.route === "/" ? "" : sp.route.slice(1)}page.tsx\`).`, "Stub each section component so the page renders, then hand out the work orders."]
      : ["Paste `fonts.css` and the brief's tokens into `html/css/site.css`.", `Create \`html/${sp.route === "/" ? "" : sp.route.slice(1)}index.html\` with the head and one placeholder comment per section.`, "Hand out the work orders; builders write partials; the lead pastes each partial into the page when it passes."]),
    "## Section builders (in parallel)", "",
    "Each builder owns exactly one file and must not edit shared files (globals, layout, the route file). Ask the lead for shared changes.", "",
    mdTable(["Id", "Section", "Height", "Owns", "Work order"], rows),
    "## Done", "",
    `Every section passes its own check, then the lead runs \`npm run compare -- ${site} --page ${sp.page}\` for the whole page.`, "",
  ].join("\n"));
  return rel(readme);
}

interface SectionBriefInput {
  c: Stored;
  s: SectionInfo;
  mobile?: SectionInfo;
  id: string;
  file: string;
  target: Target;
  scenes: PageCapture["scenes"];
  local: (u: string) => string;
  route: string;
}

function renderSectionBrief({ c, s, mobile, id, file, target, scenes, local }: SectionBriefInput): string {
  const specRows = (sec: SectionInfo): unknown[][] =>
    sec.elements.map((e) => [e.tag, e.text, `${e.box.w}x${e.box.h} @ ${e.box.x},${e.box.y - sec.box.y}`, e.font, e.color, e.background, e.padding, e.radius, e.border]);
  const specHead = ["El", "Text", "Box (y relative to section)", "Font", "Color", "Bg", "Padding", "Radius", "Border"];
  const out: string[] = [
    `# Work order ${id}: ${s.name.slice(4)}`, "",
    `Source: ${c.finalUrl}`, "",
    "## You own", "",
    `\`${file}\`. Edit only this file. ${target === "next" ? `Export a component whose root element has \`data-clone-section="${id}"\`.` : `Write one root element with \`data-clone-section="${id}"\`.`}`, "",
    "## Look at", "",
    bullets([`screens/sections/desktop-${id}.png`, `screens/sections/mobile-${id}.png`].map((x) => `\`${x}\``)),
    `Desktop box: ${s.box.w}x${s.box.h}, background ${s.background}${s.backgroundImage ? ` + image ${local(s.backgroundImage)}` : ""}, position ${s.position}.${mobile ? ` Mobile box: ${mobile.box.w}x${mobile.box.h}.` : ""}`, "",
  ];
  if (scenes.length) {
    out.push("## Pinned scroll scene", "", "This section is a sticky stage. Build it with the clone kit (docs/clone-kit.md):", "");
    for (const sc of scenes) {
      out.push(`- ${sc.viewport}: track ${sc.track.trackHeight}px, sticky top ${sc.track.stickyTop}px, boundaries \`[${sceneBoundaries(sc.timeline).join(", ")}]\`${sc.sequence ? `, sequence \`${sc.sequence.publicPath}\` (${sc.sequence.frames} frames, ${sc.sequence.width}x${sc.sequence.height})` : ""}`);
      out.push(...sc.timeline.map((t) => `  - ${Math.round(t.from * 100)}%-${Math.round(t.to * 100)}%: ${t.label || "(transition)"}`));
      if (sc.curves?.some((c) => c.curve.some(([, o]) => o > 0.05 && o < 0.95))) out.push(`  - crossfade curves (\`curves\` prop): \`${JSON.stringify(sc.curves.map((c) => c.curve))}\``);
    }
    out.push("");
  }
  out.push("## Copy (verbatim)", "", "```text", s.text.trim(), "```", "");
  if (s.images.length) out.push("## Images", "", bullets(s.images.map((i) => `${local(i.src)} (alt "${i.alt}", shown ${i.w}x${i.h})`)));
  if (s.links.length) out.push("## Links", "", bullets(s.links.map((l) => `[${l.text || "(no text)"}](${l.href})`)));
  const hovers = (c.hovers ?? []).filter((h) => h.y >= s.box.y && h.y < s.box.y + s.box.h);
  if (hovers.length) {
    out.push("## Hover states", "", mdTable(["Control", "Changes on hover", "Transition", "Opens"], hovers.map((h) => [
      h.label, h.changes.map((x) => `${x.prop}: ${x.from} -> ${x.to}`).join("; ") || "(no style change)", h.transition || "instant", h.reveals ? `${h.reveals} links` : "",
    ])));
  }
  out.push("## Desktop specs", "", mdTable(specHead, specRows(s)));
  if (mobile) out.push("## Mobile specs", "", mdTable(specHead, specRows(mobile)));
  out.push("## Done when", "", `\`npm run compare -- ${c.site} --page ${c.page} --section ${id}\` passes (report in \`compare/section-${id}/\`), and any issue from \`audit.md\` that points at this section is fixed.`, "");
  return out.join("\n");
}
