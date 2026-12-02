// Page weight, images, loading order and the Core Web Vitals we can measure
// in a lab run. Timings come from the machine running the audit, so treat
// them as relative signals, not field data.

import { formatBytes } from "../../shared/markdown.ts";
import { issue, type Issue, type PageFacts } from "../types.ts";

export function performanceChecks(f: PageFacts): Issue[] {
  const out: Issue[] = [];
  const page = new URL(f.url).pathname;
  const total = f.resources.reduce((n, r) => n + r.bytes, 0);

  if (total > 3 * 1024 * 1024) {
    const biggest = [...f.resources].sort((a, b) => b.bytes - a.bytes).slice(0, 5);
    out.push(issue({ id: "perf/page-weight", category: "Performance", severity: total > 6 * 1024 * 1024 ? "high" : "medium", fixWhere: "rebuild",
      title: `Page downloads ${formatBytes(total)} (${f.viewport})`, magnitude: total, detail: "Heavy pages load slowly on mobile data and cost visitors money.",
      fix: "Compress and resize the largest files listed; aim under 1.5 MB for a marketing page." },
    [`${page} at ${f.viewport}`, ...biggest.map((r) => `${page} at ${f.viewport}: ${formatBytes(r.bytes)} ${r.url}`)]));
  }

  const oversized = f.images.filter((i) =>
    (i.renderedW > 0 && i.naturalW > 400 && i.naturalW > i.renderedW * 2.5) || (i.bytes ?? 0) > 500 * 1024);
  if (oversized.length) {
    out.push(issue({ id: "perf/oversized-images", category: "Performance", severity: "medium", fixWhere: "rebuild",
      title: "Images much larger than they are shown", detail: "Sending a 3000px image into a 600px slot wastes bandwidth and slows the largest paint.",
      fix: "Export each image at about 2x its displayed width and serve responsive sizes (srcset)." },
    oversized.map((i) => `${page}: ${i.naturalW}x${i.naturalH} shown at ${i.renderedW}x${i.renderedH}${i.bytes ? `, ${formatBytes(i.bytes)}` : ""} (${i.src.split("/").pop()})`)));
  }

  const legacy = f.images.filter((i) => (i.format === "jpg" || i.format === "png") && (i.bytes ?? 0) > 150 * 1024);
  if (legacy.length) {
    out.push(issue({ id: "perf/image-format", category: "Performance", severity: "low", fixWhere: "rebuild",
      title: "Large JPEG/PNG images", detail: "WebP or AVIF is typically 25-50% smaller at the same quality.",
      fix: "Convert these to WebP or AVIF." },
    legacy.map((i) => `${page}: ${formatBytes(i.bytes ?? 0)} ${i.src.split("/").pop()}`)));
  }

  const eager = f.images.filter((i) => !i.aboveFold && i.loading !== "lazy" && i.renderedW > 1);
  if (eager.length >= 3) {
    out.push(issue({ id: "perf/lazy-loading", category: "Performance", severity: "low", fixWhere: "rebuild",
      title: "Below-the-fold images load immediately", detail: "Images the visitor has not scrolled to compete with the first screen for bandwidth.",
      fix: "Add loading=\"lazy\" to images below the first screen." }, eager.map((i) => `${page}: ${i.src.split("/").pop()}`)));
  }

  if (f.renderBlockingScripts.length) {
    out.push(issue({ id: "perf/render-blocking", category: "Performance", severity: "medium", fixWhere: "rebuild",
      title: "Scripts block the first render", detail: "Classic <script> tags in <head> without async or defer stop the page from painting until they download and run.",
      fix: "Add defer (or async for independent scripts), or move them to the end of body." },
    f.renderBlockingScripts.map((s) => `${page}: ${s}`)));
  }

  const { lcp, cls, ttfb } = f.timing;
  if (lcp > 2500) {
    out.push(issue({ id: "perf/lcp", category: "Performance", severity: lcp > 4000 ? "high" : "medium", fixWhere: "rebuild",
      title: `Largest content paints at ${(lcp / 1000).toFixed(1)}s (${f.viewport})`, magnitude: lcp, detail: "Google treats over 2.5s as needing improvement. Lab measurement from the audit machine.",
      fix: "Preload the hero image or font, shrink it, and remove render-blocking work before it." }, [page]));
  }
  if (cls > 0.1) {
    out.push(issue({ id: "perf/cls", category: "Performance", severity: cls > 0.25 ? "high" : "medium", fixWhere: "rebuild",
      title: `Layout shifts while loading (CLS ${cls.toFixed(2)}, ${f.viewport})`, magnitude: cls, detail: "Content jumping under the visitor's thumb causes mis-taps. Google's threshold is 0.1.",
      fix: "Give images and embeds width/height or aspect-ratio, and reserve space for late content." }, [page]));
  }
  if (ttfb > 800) {
    out.push(issue({ id: "perf/ttfb", category: "Performance", severity: "low", fixWhere: "hosting",
      title: `Server takes ${Math.round(ttfb)}ms to respond`, magnitude: ttfb, detail: "A slow first byte delays everything else.",
      fix: "Serve the page statically from a CDN (the rebuild's static export does this)." }, [page]));
  }

  const fonts = f.resources.filter((r) => r.type === "font");
  const fontBytes = fonts.reduce((n, r) => n + r.bytes, 0);
  if (fonts.length > 6 || fontBytes > 300 * 1024) {
    out.push(issue({ id: "perf/fonts", category: "Performance", severity: "low", fixWhere: "rebuild",
      title: `${fonts.length} font files, ${formatBytes(fontBytes)}`, detail: "Each font file delays text rendering or causes a flash of fallback text.",
      fix: "Use variable fonts, subset to the characters used, and drop unused weights." }, fonts.map((r) => `${page}: ${r.url.split("/").pop()}`)));
  }

  if (f.resources.length > 100) {
    out.push(issue({ id: "perf/request-count", category: "Performance", severity: "low", fixWhere: "rebuild",
      title: `${f.resources.length} network requests`, detail: "Many small requests add latency, especially on mobile.",
      fix: "Remove unused third-party scripts and combine small assets." }, [page]));
  }
  return out;
}
