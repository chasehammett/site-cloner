// research/<site>/site.json: the list of captured pages. Compare, plan and
// CI read it to know which pages exist and where each is rebuilt.

import { readFile, writeFile } from "node:fs/promises";
import { sitePaths } from "./research-paths.ts";

export interface SitePage {
  url: string; // source URL
  page: string; // page slug, e.g. "home", "services-websites"
  route: string; // local route, e.g. "/", "/services/websites/"
  title: string;
  sections: number;
}

export interface SiteIndex {
  site: string;
  origin: string;
  capturedAt: string;
  pages: SitePage[];
}

export async function readSiteIndex(site: string): Promise<SiteIndex> {
  try {
    return JSON.parse(await readFile(sitePaths(site).siteJson, "utf8")) as SiteIndex;
  } catch {
    throw new Error(`No capture found for "${site}". Run: npm run capture -- <url>`);
  }
}

/** Merge pages into the existing index (re-capturing one page keeps the others). */
export async function writeSiteIndex(index: SiteIndex): Promise<void> {
  let pages = index.pages;
  try {
    const old = JSON.parse(await readFile(sitePaths(index.site).siteJson, "utf8")) as SiteIndex;
    const fresh = new Set(index.pages.map((p) => p.page));
    pages = [...old.pages.filter((p) => !fresh.has(p.page)), ...index.pages];
  } catch {
    // first capture
  }
  pages.sort((a, b) => (a.route === "/" ? -1 : b.route === "/" ? 1 : a.route.localeCompare(b.route)));
  await writeFile(sitePaths(index.site).siteJson, JSON.stringify({ ...index, pages }, null, 2));
}
