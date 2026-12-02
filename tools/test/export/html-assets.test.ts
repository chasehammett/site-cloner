import { describe, expect, it } from "vitest";
import { inlinePartials, referencedSitePaths } from "../../export/html-assets.ts";
import { renderRobots, renderSitemap } from "../../export/seo-render.ts";

describe("referencedSitePaths", () => {
  it("finds /sites/ paths in HTML, CSS and JS, without query strings", () => {
    const text = `<img src="/sites/a/images/x.webp?v=2"> url(/sites/a/fonts/f.woff2) data-sequence='/sites/a/sequences/s1' "/other/x.png"`;
    expect(referencedSitePaths(text)).toEqual(["/sites/a/images/x.webp", "/sites/a/fonts/f.woff2", "/sites/a/sequences/s1"]);
  });
});

describe("inlinePartials", () => {
  it("replaces include markers with partial contents", async () => {
    const read = async (p: string): Promise<string> => `  <section>${p}</section>\n`;
    expect(await inlinePartials("<main><!-- include partials/home/s01.html --></main>", read)).toBe("<main><section>partials/home/s01.html</section></main>");
  });
});

describe("seo files", () => {
  it("renders a sitemap and robots.txt for the production origin", () => {
    const xml = renderSitemap("https://www.shop.org/", ["/", "/about/"], "2026-12-02");
    expect(xml).toContain("<loc>https://www.shop.org/about/</loc>");
    expect(xml).toContain("<lastmod>2026-12-02</lastmod>");
    expect(renderRobots("https://www.shop.org/")).toBe("User-agent: *\nAllow: /\n\nSitemap: https://www.shop.org/sitemap.xml\n");
  });
});
