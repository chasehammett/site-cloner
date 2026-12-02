import { describe, expect, it } from "vitest";
import { diffAudits, locationKey, renderAudit, renderAuditDiff } from "../../audit/audit-report.ts";
import { checkPage, checkSite, mergeIssues, sortIssues } from "../../audit/checks/index.ts";
import { issue, type Issue } from "../../audit/types.ts";
import { goodPage, goodSite, withMeta } from "../fixtures/page-facts.ts";

const make = (id: string, severity: Issue["severity"], where: string[], fixWhere: Issue["fixWhere"] = "rebuild"): Issue =>
  issue({ id, category: "SEO", severity, title: `${id} title`, detail: "d", fix: "f", fixWhere }, where);

describe("issue", () => {
  it("caps examples at 8 but keeps the true count", () => {
    const i = make("x", "low", Array.from({ length: 12 }, (_, n) => `p${n}`));
    expect(i.where).toHaveLength(8);
    expect(i.count).toBe(12);
  });
});

describe("mergeIssues and sortIssues", () => {
  it("combines the same check across viewports or pages, keeping the worst severity", () => {
    const merged = mergeIssues([make("a", "low", ["/1"]), make("a", "high", ["/1", "/2"]), make("b", "medium", ["/3"])]);
    expect(merged.map((i) => [i.id, i.severity, i.where, i.count])).toEqual([
      ["a", "high", ["/1", "/2"], 3],
      ["b", "medium", ["/3"], 1],
    ]);
    expect(merged[0].title).toBe("a title");
  });

  it("keeps the title of the bigger problem at equal severity", () => {
    const small = { ...make("perf/page-weight", "medium", ["/ at mobile"]), title: "3.6 MB (mobile)", magnitude: 3.6 };
    const big = { ...make("perf/page-weight", "medium", ["/ at desktop"]), title: "5.6 MB (desktop)", magnitude: 5.6 };
    expect(mergeIssues([small, big])[0].title).toBe("5.6 MB (desktop)");
    expect(mergeIssues([big, small])[0].title).toBe("5.6 MB (desktop)");
  });

  it("does not double-count identical examples", () => {
    const [m] = mergeIssues([make("a", "low", ["/1"]), make("a", "low", ["/1"])]);
    expect(m.count).toBe(1);
  });

  it("sorts by severity, then category, then id", () => {
    const sorted = sortIssues([make("z", "low", []), make("b", "high", []), make("a", "high", [])]);
    expect(sorted.map((i) => i.id)).toEqual(["a", "b", "z"]);
  });
});

describe("checkPage and checkSite", () => {
  it("runs page-level checks once and viewport checks per viewport", () => {
    const desktop = withMeta({ title: "" });
    const mobile = { ...desktop, viewport: "mobile", overflowX: 30 };
    const ids = checkPage([desktop, mobile]).map((i) => i.id);
    expect(ids).toContain("seo/title-missing");
    expect(ids).toContain("rel/horizontal-scroll");
    expect(ids.filter((i) => i === "seo/title-missing")).toHaveLength(1);
  });

  it("uses the first viewport when there is no desktop", () => {
    expect(checkPage([{ ...goodPage(), viewport: "mobile" }])).toEqual([]);
  });

  it("runs every site-level check", () => {
    expect(checkSite(goodSite())).toEqual([]);
    expect(checkSite(goodSite({ sitemapFound: false, httpRedirectsToHttps: false })).map((i) => i.id)).toEqual(["seo/sitemap-missing", "sec/http-redirect"]);
  });
});

describe("renderAudit", () => {
  it("groups by where to fix, then severity, and shows overflow counts", () => {
    const md = renderAudit("Audit: x", [
      make("seo/a", "high", Array.from({ length: 10 }, (_, n) => `/p${n}`)),
      make("sec/b", "low", ["/"], "hosting"),
      make("own/c", "medium", ["/"], "owner"),
    ], ["https://x/"]);
    expect(md).toContain("Audited 1 page at desktop");
    expect(md).toContain("| SEO | 1 | 1 | 1 |");
    expect(md.indexOf("## Fix in the rebuild")).toBeLessThan(md.indexOf("## Fix in hosting"));
    expect(md).toContain("### [HIGH] seo/a title");
    expect(md).toContain("- ...and 2 more");
    expect(md).toContain("## Needs the site owner");
  });

  it("says so when nothing was found", () => {
    const md = renderAudit("Audit", [], ["a", "b"]);
    expect(md).toContain("Audited 2 pages");
    expect(md).toContain("No issues found");
  });
});

describe("locationKey", () => {
  it("ignores origins, trailing slashes, spacing and case", () => {
    expect(locationKey("https://www.shop.org/contact/: <input#Email>  x")).toBe(locationKey("/contact: <input#email> x"));
    expect(locationKey("HTTP 404 http://localhost:4000/old/ (linked from /, /about)")).toBe("http 404 /old");
  });
});

describe("diffAudits", () => {
  it("treats the same check on a different element as new", () => {
    const d = diffAudits([make("a11y/target-size", "medium", ["/contact: <input#consent> is 22x22"])], [make("a11y/target-size", "medium", ["/: <a> \"Skip\" is 76x18"])]);
    expect(d.fixed).toHaveLength(1);
    expect(d.introduced).toHaveLength(1);
    expect(d.remaining).toHaveLength(0);
  });

  it("matches the same location across origins and trailing slashes", () => {
    const d = diffAudits([make("seo/canonical-missing", "low", ["/about"])], [make("seo/canonical-missing", "low", ["/about/"])]);
    expect(d.remaining).toHaveLength(1);
    expect(d.fixed).toHaveLength(0);
  });

  it("splits issues into fixed, still present and introduced", () => {
    const d = diffAudits([make("a", "high", ["/"]), make("b", "low", ["/"])], [make("b", "low", ["/"]), make("c", "medium", ["/"])]);
    expect(d.fixed.map((i) => i.id)).toEqual(["a"]);
    expect(d.remaining.map((i) => i.id)).toEqual(["b"]);
    expect(d.introduced.map((i) => i.id)).toEqual(["c"]);
    const md = renderAuditDiff("Rebuild audit", d);
    expect(md).toContain("Fixed: 1 · Still present: 1 · New in the rebuild: 1");
    expect(md).toContain("| medium | SEO | c title | rebuild | / |");
  });

  it("renders an example cell even for an issue with no examples", () => {
    expect(renderAuditDiff("x", diffAudits([], [make("n", "low", [])]))).toContain("| low | SEO | n title | rebuild |  |");
  });
});
