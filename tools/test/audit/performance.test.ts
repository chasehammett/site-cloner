import { describe, expect, it } from "vitest";
import { performanceChecks } from "../../audit/checks/performance.ts";
import { goodPage } from "../fixtures/page-facts.ts";

const ids = (issues: { id: string }[]): string[] => issues.map((i) => i.id);
const MB = 1024 * 1024;
const img = goodPage().images[0];
const timing = goodPage().timing;

describe("performanceChecks", () => {
  it("passes a healthy page", () => {
    expect(performanceChecks(goodPage())).toEqual([]);
  });

  it("rates page weight medium over 3 MB and high over 6 MB, listing the biggest files", () => {
    const medium = performanceChecks(goodPage({ resources: [{ url: "https://x/a.bin", type: "other", bytes: 4 * MB, status: 200 }] }));
    expect(medium[0]).toMatchObject({ id: "perf/page-weight", severity: "medium", title: "Page downloads 4.0 MB (desktop)" });
    expect(medium[0].where).toEqual(["/about/ at desktop", "/about/ at desktop: 4.0 MB https://x/a.bin"]);
    const high = performanceChecks(goodPage({ resources: [{ url: "https://x/a.bin", type: "other", bytes: 7 * MB, status: 200 }] }));
    expect(high[0].severity).toBe("high");
  });

  it("flags images far larger than shown, or over 500 KB", () => {
    const issues = performanceChecks(goodPage({
      images: [
        { ...img, naturalW: 3000, naturalH: 2000, renderedW: 600, renderedH: 400 },
        { ...img, bytes: 600 * 1024 },
        { ...img, naturalW: 300, renderedW: 50 },
      ],
    }));
    expect(issues[0]).toMatchObject({ id: "perf/oversized-images", count: 2 });
    expect(issues[0].where[0]).toBe("/about/: 3000x2000 shown at 600x400, 78.1 KB (team.webp)");
  });

  it("flags large JPEG and PNG files", () => {
    const issues = performanceChecks(goodPage({ images: [{ ...img, format: "jpg", bytes: 200 * 1024, naturalW: 800, renderedW: 600 }] }));
    expect(ids(issues)).toEqual(["perf/image-format"]);
  });

  it("flags three or more eager below-fold images", () => {
    const below = { ...img, aboveFold: false };
    expect(performanceChecks(goodPage({ images: [below, below] }))).toEqual([]);
    expect(ids(performanceChecks(goodPage({ images: [below, below, below] })))).toEqual(["perf/lazy-loading"]);
    expect(performanceChecks(goodPage({ images: [{ ...below, loading: "lazy" }, below, below] }))).toEqual([]);
  });

  it("flags render-blocking scripts", () => {
    expect(ids(performanceChecks(goodPage({ renderBlockingScripts: ["https://x/app.js"] })))).toEqual(["perf/render-blocking"]);
  });

  it("grades LCP, CLS and TTFB against their thresholds", () => {
    expect(performanceChecks(goodPage({ timing: { ...timing, lcp: 3000 } }))[0]).toMatchObject({ id: "perf/lcp", severity: "medium" });
    expect(performanceChecks(goodPage({ timing: { ...timing, lcp: 5000 } }))[0].severity).toBe("high");
    expect(performanceChecks(goodPage({ timing: { ...timing, cls: 0.15 } }))[0]).toMatchObject({ id: "perf/cls", severity: "medium" });
    expect(performanceChecks(goodPage({ timing: { ...timing, cls: 0.3 } }))[0].severity).toBe("high");
    expect(performanceChecks(goodPage({ timing: { ...timing, ttfb: 1200 } }))[0]).toMatchObject({ id: "perf/ttfb", fixWhere: "hosting" });
  });

  it("flags heavy font loading and many requests", () => {
    const fonts = Array.from({ length: 7 }, (_, i) => ({ url: `https://x/f${i}.woff2`, type: "font", bytes: 20_000, status: 200 }));
    expect(ids(performanceChecks(goodPage({ resources: fonts })))).toEqual(["perf/fonts"]);
    const many = Array.from({ length: 101 }, (_, i) => ({ url: `https://x/${i}.js`, type: "script", bytes: 100, status: 200 }));
    expect(ids(performanceChecks(goodPage({ resources: many })))).toEqual(["perf/request-count"]);
  });
});
