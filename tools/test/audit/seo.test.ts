import { describe, expect, it } from "vitest";
import { seoChecks, siteSeoChecks } from "../../audit/checks/seo.ts";
import { goodPage, goodSite, withMeta } from "../fixtures/page-facts.ts";

const ids = (issues: { id: string }[]): string[] => issues.map((i) => i.id);

describe("seoChecks", () => {
  it("passes a healthy page", () => {
    expect(seoChecks(goodPage())).toEqual([]);
  });

  it("flags a missing title as high", () => {
    const [i] = seoChecks(withMeta({ title: "  " }));
    expect(i).toMatchObject({ id: "seo/title-missing", severity: "high", where: ["/about/"] });
  });

  it("flags titles that are too short or too wide in pixels", () => {
    expect(seoChecks(withMeta({ title: "Home" }))[0].title).toBe("Title is only 4 characters");
    const wide = seoChecks(withMeta({ title: "W".repeat(40) }));
    expect(wide[0]).toMatchObject({ id: "seo/title-length", title: "Title is about 755px wide and may be cut off" });
    // 61 narrow characters fit: width, not count, decides
    expect(seoChecks(withMeta({ title: "i".repeat(61) }))).toEqual([]);
  });

  it("flags missing, short and too-wide descriptions", () => {
    expect(ids(seoChecks(withMeta({ description: "" })))).toEqual(["seo/description-missing"]);
    expect(seoChecks(withMeta({ description: "Too short." }))[0]).toMatchObject({ title: "Meta description is only 10 characters", where: ["/about/"] });
    const long = "Hardware, paint, garden supplies and key cutting from Harbor & Pine in Harbor Point. Order online for same-day pickup, or ask our staff about rentals and repairs.";
    const [i] = seoChecks(withMeta({ description: long }));
    expect(i.title).toBe("Meta description is about 931px wide and will likely be cut off");
    expect(i.where[0]).toBe('/about/: desktop shows "Hardware, paint, garden supplies and key cutting from Harbor & Pine in Harbor Point. Order online for same-day pickup, or ask our staff about rentals and..."');
    const fits = "Hardware, paint and garden supplies in Harbor Point. Same-day pickup, tool rentals, key cutting and friendly advice from a family-run store since 1998.";
    expect(seoChecks(withMeta({ description: fits }))).toEqual([]);
  });

  it("flags missing and multiple h1s", () => {
    expect(ids(seoChecks(goodPage({ headings: [{ level: 2, text: "x" }] })))).toEqual(["seo/h1-missing"]);
    const multi = seoChecks(goodPage({ headings: [{ level: 1, text: "a" }, { level: 1, text: "b" }] }));
    expect(multi[0]).toMatchObject({ id: "seo/h1-multiple", count: 2 });
  });

  it("flags skipped heading levels", () => {
    const [i] = seoChecks(goodPage({ headings: [{ level: 1, text: "a" }, { level: 3, text: "b" }] }));
    expect(i).toMatchObject({ id: "seo/heading-skip", where: ['/about/: h1 -> h3 ("b")'] });
  });

  it("flags noindex, missing canonical, social tags and favicon", () => {
    expect(ids(seoChecks(withMeta({ robots: "noindex, nofollow" })))).toEqual(["seo/noindex"]);
    expect(ids(seoChecks(withMeta({ canonical: "" })))).toEqual(["seo/canonical-missing"]);
    const social = seoChecks(withMeta({ ogTitle: "", ogImage: "" }));
    expect(social[0].title).toBe("Missing og:title and og:image");
    expect(seoChecks(withMeta({ ogImage: "" }))[0].title).toBe("Missing og:image");
    expect(ids(seoChecks(withMeta({ hasFavicon: false })))).toEqual(["seo/favicon-missing"]);
  });
});

describe("siteSeoChecks", () => {
  it("passes a healthy site", () => {
    expect(siteSeoChecks(goodSite())).toEqual([]);
  });

  it("flags missing robots.txt and sitemap", () => {
    const issues = siteSeoChecks(goodSite({ robotsTxt: { found: false, sitemaps: [], disallowAll: false }, sitemapFound: false }));
    expect(ids(issues)).toEqual(["seo/robots-missing", "seo/sitemap-missing"]);
  });

  it("flags a robots.txt that blocks everything", () => {
    expect(ids(siteSeoChecks(goodSite({ robotsTxt: { found: true, sitemaps: [], disallowAll: true } })))).toEqual(["seo/robots-blocks-all"]);
  });

  it("flags duplicate titles and descriptions across pages", () => {
    const pages = [
      { url: "https://a.org/", title: "Same", description: "Same desc" },
      { url: "https://a.org/b/", title: "Same", description: "Same desc" },
      { url: "https://a.org/c/", title: "", description: "" },
    ];
    const issues = siteSeoChecks(goodSite({ pages }));
    expect(ids(issues)).toEqual(["seo/duplicate-titles", "seo/duplicate-descriptions"]);
    expect(issues[0].where[0]).toBe('"Same" on /, /b/');
  });
});
