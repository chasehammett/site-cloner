// Find the pages of a site: sitemap.xml first, then links followed
// breadth-first from the start page, same origin only.

import type { Browser } from "playwright";
import { gotoChecked, newContext, VIEWPORTS } from "../shared/browser.ts";
import { pageUrl, sitemapLocs } from "./crawl-urls.ts";


export async function discoverPages(browser: Browser, start: string, maxPages: number): Promise<string[]> {
  const ctx = await newContext(browser, VIEWPORTS.find((v) => v.name === "desktop")!);
  const found: string[] = [];
  const queue: string[] = [];
  const add = (href: string, base: string): void => {
    const u = pageUrl(href, base);
    if (u && !found.includes(u) && !queue.includes(u)) queue.push(u);
  };

  const first = await ctx.newPage();
  await gotoChecked(first, start, "crawl");
  const origin = new URL(first.url()).origin;
  add(first.url(), first.url());
  await first.close();

  // Sitemap URLs (one level of sitemap index).
  for (const sm of [`${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`]) {
    const res = await ctx.request.get(sm, { timeout: 15_000, failOnStatusCode: false }).catch(() => null);
    if (!res?.ok()) continue;
    for (const loc of sitemapLocs(await res.text())) {
      if (/\.xml$/i.test(loc)) {
        const child = await ctx.request.get(loc, { timeout: 15_000, failOnStatusCode: false }).catch(() => null);
        if (child?.ok()) sitemapLocs(await child.text()).forEach((l) => add(l, origin));
      } else add(loc, origin);
    }
    break;
  }

  while (queue.length && found.length < maxPages) {
    const url = queue.shift()!;
    const page = await ctx.newPage();
    try {
      await gotoChecked(page, url, "crawl");
      found.push(pageUrl(page.url(), origin) ?? url);
      const hrefs = await page.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => (a as HTMLAnchorElement).href));
      hrefs.forEach((h) => add(h, page.url()));
    } catch (e) {
      console.log(`  skipped ${url}: ${(e as Error).message.split("\n")[0]}`);
    } finally {
      await page.close();
    }
  }
  await ctx.close();
  return [...new Set(found)];
}
