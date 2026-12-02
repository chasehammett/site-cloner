# tools/

The measuring code. Every npm script enters through `cli.ts`. TypeScript runs directly on Node 22.18+ (type stripping), with no build step.

```
cli.ts                     argument parsing and the command list (npm run help)

shared/                    used by every command
  browser.ts               viewports, loading a page like a visitor, screenshots, scroll frames
  page-probes.ts           in-page measurements: sections, element specs, design tokens, health
  research-paths.ts        where every output file lives (the only place that knows)
  site-index.ts            research/<site>/site.json read/write
  naming.ts                slugs, routes, component and file names
  local-url.ts             where a captured page lives on the rebuild
  sniff.ts                 file type and image size from bytes
  css.ts                   @font-face and breakpoint parsing
  geometry.ts, markdown.ts small helpers

capture/                   npm run capture
  capture-site.ts          orchestrates: crawl, capture each page, write assets and reports
  capture-page.ts          one page at every viewport
  assets.ts                collects, downloads, verifies and writes every asset
  scroll-scenes.ts         records pinned scenes and canvas animations
  scene-timeline.ts        pure: samples -> timeline -> scene boundaries
  crawl.ts / crawl-urls.ts page discovery (runtime / pure URL rules)
  capture-report.ts        brief.md, content.md, specs.md

audit/                     npm run audit
  audit-site.ts            loads pages, gathers facts, runs checks, writes reports
  audit-probe.ts           in-page fact gathering
  types.ts                 PageFacts, SiteFacts, Issue
  checks/                  one pure file per category; index.ts runs them all
  contrast.ts              WCAG contrast math
  audit-report.ts          audit.md and the rebuild diff

compare/                   npm run compare / verify
  compare-site.ts          one page, one section, or all pages
  compare-page.ts          snapshots, pairing sections, scoring one page
  pixel-diff.ts            in-browser canvas diff (no image library)
  scoring.ts               penalties, grades, drift regions
  copy-check.ts            missing copy
  compare-report.ts        report.md and compare-summary.md

plan/                      npm run plan
  section-briefs.ts        work orders per section
  owned-files.ts           which file each section builder owns

export/                    npm run export:html, seo-files, preview, dev:html
  export-html.ts / html-assets.ts   plain-HTML export (runtime / pure)
  seo-files.ts / seo-render.ts      robots.txt and sitemap.xml (runtime / pure)
  serve.ts                 dependency-free static server

test/                      mirrors the folders above; fixtures/ holds shared test data
```

## Conventions

- **Pure logic lives in its own file** (`*-urls.ts`, `*-timeline.ts`, `checks/*.ts`, `*-render.ts`) so it can be unit tested without a browser. Runtime files only wire things together.
- **In-page functions** passed to `page.evaluate` (in `page-probes.ts`, `audit-probe.ts`, `pixel-diff.ts`, `scroll-scenes.ts`) are serialised into the browser. They must be self-contained: no imports and no references to module scope.
- **Never measure an error page.** Navigation goes through `gotoChecked`, which retries transient failures and throws instead of scoring a 5xx.
