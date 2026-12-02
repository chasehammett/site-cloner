import { describe, expect, it } from "vitest";
import { isUnverifiable, reliabilityChecks, siteReliabilityChecks } from "../../audit/checks/reliability.ts";
import { goodPage, goodSite } from "../fixtures/page-facts.ts";

const ids = (issues: { id: string }[]): string[] => issues.map((i) => i.id);

describe("reliabilityChecks", () => {
  it("passes a healthy page", () => {
    expect(reliabilityChecks(goodPage())).toEqual([]);
  });

  it("flags an error status and console errors (deduplicated)", () => {
    const issues = reliabilityChecks(goodPage({ status: 500, consoleErrors: ["boom", "boom"] }));
    expect(ids(issues)).toEqual(["rel/page-status", "rel/console-errors"]);
    expect(issues[1].count).toBe(1);
  });

  it("splits failed requests into own files (high) and third parties (medium)", () => {
    const issues = reliabilityChecks(goodPage({
      resources: [
        { url: "https://shop.example.org/missing.png", type: "image", bytes: 0, status: 404 },
        { url: "https://widgets.other.com/w.js", type: "script", bytes: 0, status: 503 },
      ],
    }));
    expect(issues.map((i) => [i.id, i.severity])).toEqual([["rel/missing-files", "high"], ["rel/third-party-failures", "medium"]]);
  });

  it("flags sideways scrolling on mobile only", () => {
    expect(reliabilityChecks(goodPage({ overflowX: 40 }))).toEqual([]);
    expect(ids(reliabilityChecks(goodPage({ overflowX: 40, viewport: "mobile" })))).toEqual(["rel/horizontal-scroll"]);
  });

  it("flags placeholder links", () => {
    const links = [{ href: "https://x/#", rawHref: "#", name: "Menu" }, { href: "", rawHref: "javascript:void(0)", name: "" }];
    const [i] = reliabilityChecks(goodPage({ links }));
    expect(i).toMatchObject({ id: "rel/placeholder-links", where: ['/about/: "Menu"', '/about/: "javascript:void(0)"'] });
  });
});

describe("isUnverifiable", () => {
  it("treats bot walls and social-network errors as unverifiable", () => {
    expect(isUnverifiable("https://example.com/x", 403)).toBe(true);
    expect(isUnverifiable("https://www.facebook.com/page/", 400)).toBe(true);
    expect(isUnverifiable("https://example.com/x", 404)).toBe(false);
    expect(isUnverifiable("not a url", 404)).toBe(false);
  });
});

describe("siteReliabilityChecks", () => {
  it("passes a healthy site", () => {
    expect(siteReliabilityChecks(goodSite())).toEqual([]);
  });

  it("separates own broken links, external broken links and unverifiable ones", () => {
    const issues = siteReliabilityChecks(goodSite({
      links: [
        { url: "https://shop.example.org/old/", status: 404, fromPages: ["/"] },
        { url: "https://gone.example.net/", status: 0, error: "ENOTFOUND", fromPages: ["/", "/about/"] },
        { url: "https://www.instagram.com/shop/", status: 429, fromPages: ["/"] },
      ],
    }));
    expect(ids(issues)).toEqual(["rel/broken-links", "rel/broken-external-links", "rel/links-unverified"]);
    expect(issues[0].where[0]).toBe("HTTP 404 https://shop.example.org/old/ (linked from /)");
    expect(issues[1].where[0]).toBe("ENOTFOUND https://gone.example.net/ (linked from /, /about/)");
  });
});
