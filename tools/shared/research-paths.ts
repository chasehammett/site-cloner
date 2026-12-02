// The one place that decides where every output file lives.
// See docs/research-layout.md for what each file is for.

import { join, resolve } from "node:path";

/** Repository root (tools/shared/ -> ../..). */
export const ROOT = resolve(import.meta.dirname, "..", "..");

export interface SitePaths {
  dir: string; // research/<site>/
  siteJson: string; // list of captured pages
  siteAudit: string; // site-wide audit summary (markdown)
  siteAuditJson: string;
  compareSummary: string; // latest compare across all pages
  stylesheets: string; // source stylesheets, for reference
  scriptsDir: string; // every script and data file the site loads, for reference and the mirror
  scriptsJson: string;
  scriptsMd: string; // catalog: what each script is and what to do with it
  mirrorDir: string; // mirror/<site>/: working offline copy from `npm run mirror`
  publicDir: string; // public/sites/<site>/ (assets served by the rebuild)
  publicUrl: string; // /sites/<site>
}

export function sitePaths(site: string, root = ROOT): SitePaths {
  const dir = join(root, "research", site);
  return {
    dir,
    siteJson: join(dir, "site.json"),
    siteAudit: join(dir, "audit.md"),
    siteAuditJson: join(dir, "audit.json"),
    compareSummary: join(dir, "compare-summary.md"),
    stylesheets: join(dir, "source-css"),
    scriptsDir: join(dir, "source-scripts"),
    scriptsJson: join(dir, "scripts.json"),
    scriptsMd: join(dir, "scripts.md"),
    mirrorDir: join(root, "mirror", site),
    publicDir: join(root, "public", "sites", site),
    publicUrl: `/sites/${site}`,
  };
}

export interface PagePaths {
  dir: string; // research/<site>/pages/<page>/
  brief: string;
  content: string;
  specs: string;
  fonts: string;
  captureJson: string;
  sourceHtml: string;
  audit: string;
  auditJson: string;
  rebuildAudit: string;
  screensFull: string; // full-page screenshots, one per viewport
  screensFrames: string; // viewport screenshots one screen apart
  screensSections: string; // one crop per section per viewport
  sectionBriefs: string; // work orders written by `npm run plan`
  compareLatest: string;
  compareHistory: string;
}

export function pagePaths(site: string, page: string, root = ROOT): PagePaths {
  const dir = join(root, "research", site, "pages", page);
  return {
    dir,
    brief: join(dir, "brief.md"),
    content: join(dir, "content.md"),
    specs: join(dir, "specs.md"),
    fonts: join(dir, "fonts.css"),
    captureJson: join(dir, "capture.json"),
    sourceHtml: join(dir, "source.html"),
    audit: join(dir, "audit.md"),
    auditJson: join(dir, "audit.json"),
    rebuildAudit: join(dir, "audit-rebuild.md"),
    screensFull: join(dir, "screens", "full"),
    screensFrames: join(dir, "screens", "frames"),
    screensSections: join(dir, "screens", "sections"),
    sectionBriefs: join(dir, "sections"),
    compareLatest: join(dir, "compare", "latest"),
    compareHistory: join(dir, "compare", "history.md"),
  };
}

/** Path relative to the repository root, for printing and for links in reports. */
export function rel(path: string, root = ROOT): string {
  return path.startsWith(root) ? path.slice(root.length + 1) : path;
}
