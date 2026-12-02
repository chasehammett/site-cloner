import { describe, expect, it } from "vitest";
import { pageUrl, sitemapLocs } from "../../capture/crawl-urls.ts";

const BASE = "https://www.shop.org/";

describe("pageUrl", () => {
  it.each([
    ["/about", "https://www.shop.org/about"],
    ["https://shop.org/team/?ref=nav#top", "https://www.shop.org/team/"],
    ["http://www.shop.org/x", "https://www.shop.org/x"],
  ])("keeps same-site page %s", (href, expected) => {
    expect(pageUrl(href, BASE)).toBe(expected);
  });

  it.each(["https://other.org/", "mailto:a@shop.org", "tel:+18085551234", "/brochure.pdf", "/img/a.JPG", "/wp-admin/", "/cart", "http://[bad"])(
    "skips %s", (href) => {
      expect(pageUrl(href, BASE)).toBeNull();
    });
});

describe("sitemapLocs", () => {
  it("reads <loc> entries and unescapes ampersands", () => {
    const xml = "<urlset><url><loc> https://a.org/ </loc></url><url><loc>https://a.org/?a=1&amp;b=2</loc></url></urlset>";
    expect(sitemapLocs(xml)).toEqual(["https://a.org/", "https://a.org/?a=1&b=2"]);
  });
});
