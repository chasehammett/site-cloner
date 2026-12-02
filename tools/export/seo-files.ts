// `npm run seo-files`: write robots.txt and sitemap.xml for the rebuild from
// the captured page list, so the rebuild fixes the audit's missing-file issues.

import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ROOT } from "../shared/research-paths.ts";
import { readSiteIndex } from "../shared/site-index.ts";
import { renderRobots, renderSitemap } from "./seo-render.ts";

export async function writeSeoFiles(site: string, productionOrigin: string, target: "next" | "html"): Promise<string[]> {
  const index = await readSiteIndex(site);
  const dir = join(ROOT, target === "html" ? "html" : "public");
  const today = new Date().toISOString().slice(0, 10);
  const sitemap = join(dir, "sitemap.xml");
  const robots = join(dir, "robots.txt");
  await writeFile(sitemap, renderSitemap(productionOrigin, index.pages.map((p) => p.route), today));
  await writeFile(robots, renderRobots(productionOrigin));
  return [sitemap, robots];
}
