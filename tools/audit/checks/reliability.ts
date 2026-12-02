// Things that are visibly broken: errors, failed files, dead links, pages
// that scroll sideways on a phone.

import { issue, type Issue, type PageFacts, type SiteFacts } from "../types.ts";

export function reliabilityChecks(f: PageFacts): Issue[] {
  const out: Issue[] = [];
  const page = new URL(f.url).pathname;
  const origin = new URL(f.url).origin;

  if (f.status >= 400) {
    out.push(issue({ id: "rel/page-status", category: "Reliability", severity: "high", fixWhere: "owner",
      title: `Page returns HTTP ${f.status}`, detail: "Visitors and search engines get an error.", fix: "Restore the page or redirect it." }, [page]));
  }
  if (f.consoleErrors.length) {
    out.push(issue({ id: "rel/console-errors", category: "Reliability", severity: "medium", fixWhere: "rebuild",
      title: "JavaScript errors on load", detail: "Errors often mean a feature silently does not work.",
      fix: "Do not port the failing script; rebuild the behaviour it was meant to provide." }, [...new Set(f.consoleErrors)].map((e) => `${page}: ${e}`)));
  }
  const failed = f.resources.filter((r) => r.status >= 400);
  const own = failed.filter((r) => r.url.startsWith(origin));
  const third = failed.filter((r) => !r.url.startsWith(origin));
  if (own.length) {
    out.push(issue({ id: "rel/missing-files", category: "Reliability", severity: "high", fixWhere: "rebuild",
      title: "Files the page asks for are missing", detail: "Broken images, styles or scripts on the site's own server.",
      fix: "Drop the reference or restore the file in the rebuild." }, own.map((r) => `${page}: HTTP ${r.status} ${r.url}`)));
  }
  if (third.length) {
    out.push(issue({ id: "rel/third-party-failures", category: "Reliability", severity: "medium", fixWhere: "rebuild",
      title: "Third-party requests fail", detail: "An embed, tracker or font host returns errors.",
      fix: "Remove dead third-party embeds or replace them." }, third.map((r) => `${page}: HTTP ${r.status} ${r.url}`)));
  }
  if (f.viewport === "mobile" && f.overflowX > 1) {
    out.push(issue({ id: "rel/horizontal-scroll", category: "Reliability", severity: "medium", fixWhere: "rebuild",
      title: `Page scrolls sideways by ${f.overflowX}px on a phone`, detail: "Something is wider than the screen, so the page wobbles when scrolled.",
      fix: "Find the overflowing element (often a fixed-width image, table or long word) and constrain it." }, [page]));
  }
  const dead = f.links.filter((l) => l.rawHref === "#" || /^javascript:/i.test(l.rawHref));
  if (dead.length) {
    out.push(issue({ id: "rel/placeholder-links", category: "Reliability", severity: "low", fixWhere: "rebuild",
      title: "Links that go nowhere", detail: "href=\"#\" or javascript: links do nothing for people without JavaScript and confuse assistive tech.",
      fix: "Point them at a real page, or make them <button>s if they trigger an action." }, dead.map((l) => `${page}: "${l.name || l.rawHref}"`)));
  }
  return out;
}

/** Statuses some sites send to automated checkers even when the link works. */
const BOT_WALL = new Set([401, 403, 405, 429, 999]);
/** Social networks answer automated requests with errors (often 400) for pages that work in a browser. */
const SOCIAL = /(^|\.)(facebook|instagram|linkedin|x|twitter|tiktok|pinterest|yelp)\.com$/i;

export function isUnverifiable(url: string, status: number): boolean {
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    return false;
  }
  return BOT_WALL.has(status) || (status >= 400 && SOCIAL.test(host));
}

export function siteReliabilityChecks(s: SiteFacts): Issue[] {
  const out: Issue[] = [];
  const broken = s.links.filter((l) => (l.status >= 400 && !isUnverifiable(l.url, l.status)) || (l.status === 0 && l.error));
  const own = broken.filter((l) => l.url.startsWith(s.origin));
  const external = broken.filter((l) => !l.url.startsWith(s.origin));
  const fmt = (l: SiteFacts["links"][number]): string => `${l.status ? `HTTP ${l.status}` : l.error} ${l.url} (linked from ${l.fromPages.slice(0, 3).join(", ")})`;
  if (own.length) {
    out.push(issue({ id: "rel/broken-links", category: "Reliability", severity: "high", fixWhere: "rebuild",
      title: "Broken links to the site's own pages", detail: "Visitors hit error pages; search engines lose trust in the site.",
      fix: "Point each link at the right page, or rebuild the missing page." }, own.map(fmt)));
  }
  if (external.length) {
    out.push(issue({ id: "rel/broken-external-links", category: "Reliability", severity: "medium", fixWhere: "owner",
      title: "Broken links to other sites", detail: "Outbound links that no longer work make the site look unmaintained.",
      fix: "Ask the owner for the current destination, or remove the link." }, external.map(fmt)));
  }
  const walled = s.links.filter((l) => isUnverifiable(l.url, l.status));
  if (walled.length) {
    out.push(issue({ id: "rel/links-unverified", category: "Reliability", severity: "low", fixWhere: "owner",
      title: "Links that refused the automated check", detail: "These sites block automated requests, so the links could not be verified. They may be fine.",
      fix: "Click through these by hand once." }, walled.map(fmt)));
  }
  return out;
}
