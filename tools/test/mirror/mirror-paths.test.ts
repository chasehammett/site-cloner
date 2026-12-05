import { describe, expect, it } from "vitest";
import { isText, mirrorPath, rewriteOrigins } from "../../mirror/mirror-paths.ts";

const ORIGIN = "https://www.shop.org";

describe("mirrorPath", () => {
  it.each([
    ["https://www.shop.org/", true, "index.html"],
    ["https://shop.org/about", true, "about/index.html"],
    ["https://www.shop.org/about/", true, "about/index.html"],
    ["https://www.shop.org/brand/app.js?v=3", false, "brand/app.js"],
    ["https://www.shop.org/api/items", false, "api/items"],
    ["https://www.shop.org/page.html", true, "page.html"],
    ["https://www.shop.org/a%20b.png", false, "a b.png"],
  ])("%s -> %s", (url, doc, path) => {
    expect(mirrorPath(url, ORIGIN, doc)).toBe(path);
  });

  it("refuses other sites, non-http and path traversal", () => {
    expect(mirrorPath("https://cdn.other.com/x.js", ORIGIN, false)).toBeNull();
    expect(mirrorPath("data:image/png;base64,AA", ORIGIN, false)).toBeNull();
    // The URL parser collapses encoded ".." before we see it, so this stays inside the mirror.
    expect(mirrorPath("https://www.shop.org/a/%2e%2e/%2e%2e/etc", ORIGIN, false)).toBe("etc");
    expect(mirrorPath("not a url", ORIGIN, false)).toBeNull();
  });
});

describe("isText", () => {
  it("recognises text by extension or content type", () => {
    expect(isText("a/app.js")).toBe(true);
    expect(isText("data", "application/json; charset=utf-8")).toBe(true);
    expect(isText("frames.bin", "application/octet-stream")).toBe(false);
  });
});

describe("rewriteOrigins", () => {
  it("makes links to the site root-relative and leaves other sites alone", () => {
    const html = `<a href="https://www.shop.org/about">a</a> <img src="//shop.org/i.png"> url(http://www.shop.org/f.woff2) "https://www.shop.org" https://www.shop.org.evil.com/x https://cdn.other.com/x.js`;
    expect(rewriteOrigins(html, ORIGIN)).toBe(`<a href="/about">a</a> <img src="/i.png"> url(/f.woff2) "/" https://www.shop.org.evil.com/x https://cdn.other.com/x.js`);
  });
});
