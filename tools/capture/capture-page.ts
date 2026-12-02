// Capture one page at every viewport: full-page screenshot, scroll frames,
// section crops, section outline with element specs, design tokens, and
// pinned scroll scenes. Assets go to the shared collector.

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Browser } from "playwright";
import { frameStops, fullScreenshot, MAX_HEIGHT, newContext, openAndSettle, scrollFrames, type Viewport } from "../shared/browser.ts";
import { pageSlug } from "../shared/naming.ts";
import { inPageDesign, inPageSections, type DesignInfo, type SectionInfo } from "../shared/page-probes.ts";
import { pagePaths, rel, sitePaths } from "../shared/research-paths.ts";
import type { AssetCollector } from "./assets.ts";
import { captureScenes, type SceneCapture } from "./scroll-scenes.ts";

export interface ViewportCapture {
  name: string;
  width: number;
  height: number; // document height
  fullScreenshot: string; // paths relative to the page research folder
  frames: string[];
  sectionShots: string[];
  distorted: boolean; // full-page image disagrees with document height (vh layout)
  sections: SectionInfo[];
}

export interface PageCapture {
  url: string;
  finalUrl: string;
  site: string;
  page: string;
  capturedAt: string;
  viewports: ViewportCapture[];
  design: Record<string, DesignInfo>; // desktop and mobile
  scenes: SceneCapture[];
  problems: string[];
}

/** Viewports that also get design tokens, section crops and scene capture. */
const DETAILED = new Set(["desktop", "mobile"]);

export async function capturePage(browser: Browser, url: string, site: string, assets: AssetCollector, viewports: Viewport[]): Promise<PageCapture> {
  const page = pageSlug(url);
  const paths = pagePaths(site, page);
  const s = sitePaths(site);
  for (const dir of [paths.screensFull, paths.screensFrames, paths.screensSections]) await mkdir(dir, { recursive: true });
  const result: PageCapture = { url, finalUrl: url, site, page, capturedAt: new Date().toISOString(), viewports: [], design: {}, scenes: [], problems: [] };
  const local = (p: string): string => p.slice(paths.dir.length + 1);

  for (const vp of viewports) {
    const ctx = await newContext(browser, vp);
    const tab = await ctx.newPage();
    assets.attach(tab);
    await openAndSettle(tab, url, vp);
    result.finalUrl = tab.url();

    const sections = await tab.evaluate(inPageSections);
    const shot = await fullScreenshot(tab);
    const fullPath = join(paths.screensFull, `${vp.name}.png`);
    await writeFile(fullPath, shot.png);
    const distorted = Math.abs(shot.imageHeight - Math.min(shot.scrollHeight, MAX_HEIGHT)) > 4;
    if (distorted) {
      result.problems.push(`${vp.name}: the full-page screenshot is ${shot.imageHeight}px tall but the page is ${shot.scrollHeight}px. The layout depends on viewport height (vh units or a pinned scene); trust the scroll frames.`);
    }

    const frames = await scrollFrames(tab, frameStops(shot.scrollHeight, vp.height, 16));
    const framePaths: string[] = [];
    for (const [i, f] of frames.entries()) {
      const p = join(paths.screensFrames, `${vp.name}-${String(i + 1).padStart(2, "0")}-y${f.y}.png`);
      await writeFile(p, f.png);
      framePaths.push(local(p));
    }

    const sectionShots: string[] = [];
    if (DETAILED.has(vp.name)) {
      for (const sec of sections) {
        const b = sec.box;
        if (b.y >= MAX_HEIGHT || b.w < 1 || b.h < 1) continue;
        const p = join(paths.screensSections, `${vp.name}-${sec.name.slice(0, 3)}.png`);
        await tab.screenshot({ path: p, fullPage: true, animations: "disabled", clip: { x: b.x, y: b.y, width: b.w, height: Math.min(b.h, MAX_HEIGHT - b.y) } });
        sectionShots.push(local(p));
      }
      const design = await tab.evaluate(inPageDesign);
      assets.inlineCss.push(...design.inlineCss.map((css) => ({ url: result.finalUrl, css })));
      design.inlineCss = [];
      result.design[vp.name] = design;
      result.scenes.push(...(await captureScenes(tab, vp, { publicDir: s.publicDir, publicUrl: s.publicUrl, pageSlug: page })));
      if (vp.name === "desktop") await writeFile(paths.sourceHtml, await tab.content());
    }

    result.viewports.push({ name: vp.name, width: vp.width, height: shot.scrollHeight, fullScreenshot: local(fullPath), frames: framePaths, sectionShots, distorted, sections });
    await assets.settle();
    await ctx.close();
    const sceneNote = result.scenes.filter((x) => x.viewport === vp.name).length;
    console.log(`  ${rel(paths.dir)} ${vp.name}: ${sections.length} sections, ${shot.scrollHeight}px tall${sceneNote ? `, ${sceneNote} pinned scene(s)` : ""}`);
  }
  return result;
}

/** Every asset URL a page references, for AssetCollector.fetchMissing. */
export function referencedUrls(c: PageCapture): string[] {
  const out: string[] = [];
  for (const d of Object.values(c.design)) {
    for (const v of d.videos) out.push(v.src, v.poster);
    out.push(...d.backgroundImages, ...d.meta.icons);
    if (d.meta.ogImage) out.push(new URL(d.meta.ogImage, c.finalUrl).href);
  }
  for (const vp of c.viewports) for (const s of vp.sections) for (const img of s.images) out.push(img.src);
  return out.filter(Boolean);
}
