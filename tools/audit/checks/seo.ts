// Search-engine basics: titles, descriptions, headings, indexing, sharing tags.

import { arialWidth, SERP } from "../text-width.ts";
import { issue, type Issue, type PageFacts, type SiteFacts } from "../types.ts";

export function seoChecks(f: PageFacts): Issue[] {
  const out: Issue[] = [];
  const page = new URL(f.url).pathname;
  const m = f.meta;

  if (!m.title.trim()) {
    out.push(issue({ id: "seo/title-missing", category: "SEO", severity: "high", fixWhere: "rebuild",
      title: "Page has no <title>", detail: "The title is the headline in search results and browser tabs.",
      fix: "Write a unique title of 30-60 characters naming the page topic and the business." }, [page]));
  } else {
    const px = arialWidth(m.title, SERP.title.fontPx);
    if (m.title.length < 15 || px > SERP.title.maxPx) {
      out.push(issue({ id: "seo/title-length", category: "SEO", severity: "low", fixWhere: "rebuild",
        title: m.title.length < 15 ? `Title is only ${m.title.length} characters` : `Title is about ${px}px wide and may be cut off`,
        detail: `Google truncates titles by pixel width, roughly ${SERP.title.maxPx}px (about 55-60 characters); very short titles waste the slot.`,
        fix: "Put the important words first and keep the title under about 600px (usually 50-60 characters)." }, [`${page}: "${m.title}"`]));
    }
  }

  if (!m.description.trim()) {
    out.push(issue({ id: "seo/description-missing", category: "SEO", severity: "medium", fixWhere: "rebuild",
      title: "No meta description", detail: "Without one, search engines pick arbitrary page text for the result snippet.",
      fix: "Add a 70-160 character description of the page." }, [page]));
  } else {
    const px = arialWidth(m.description, SERP.description.fontPx);
    if (m.description.length < 50 || px > SERP.description.desktopPx) {
      const cut = cutAt(m.description, SERP.description.desktopPx);
      out.push(issue({ id: "seo/description-length", category: "SEO", severity: "low", fixWhere: "rebuild",
        title: m.description.length < 50 ? `Meta description is only ${m.description.length} characters` : `Meta description is about ${px}px wide and will likely be cut off`,
        detail: `Google sets no length limit but cuts the snippet to fit the screen: roughly ${SERP.description.desktopPx}px on desktop (about 150-160 characters) and ${SERP.description.mobilePx}px on mobile (about 120). Very short descriptions undersell the page.`,
        fix: "Keep the key message and call to action in the first ~120 characters; end before about 920px." },
      [m.description.length < 50 ? page : `${page}: desktop shows "${cut}..."`]));
    }
  }

  const h1s = f.headings.filter((h) => h.level === 1);
  if (h1s.length === 0) {
    out.push(issue({ id: "seo/h1-missing", category: "SEO", severity: "medium", fixWhere: "rebuild",
      title: "No <h1> heading", detail: "The h1 tells search engines and screen readers what the page is about.",
      fix: "Make the main page heading an h1." }, [page]));
  } else if (h1s.length > 1) {
    out.push(issue({ id: "seo/h1-multiple", category: "SEO", severity: "low", fixWhere: "rebuild",
      title: `${h1s.length} <h1> headings`, detail: "One h1 per page keeps the outline clear.",
      fix: "Keep one h1; demote the others to h2." }, h1s.map((h) => `${page}: "${h.text}"`)));
  }

  const skips: string[] = [];
  for (let i = 1; i < f.headings.length; i++) {
    const prev = f.headings[i - 1].level;
    const cur = f.headings[i].level;
    if (cur > prev + 1) skips.push(`${page}: h${prev} -> h${cur} ("${f.headings[i].text}")`);
  }
  if (skips.length) {
    out.push(issue({ id: "seo/heading-skip", category: "SEO", severity: "low", fixWhere: "rebuild",
      title: "Heading levels skip", detail: "Jumping from h2 to h4 breaks the document outline used by screen readers and crawlers.",
      fix: "Use consecutive heading levels; style them with CSS instead of picking levels for size." }, skips));
  }

  if (/noindex/i.test(m.robots)) {
    out.push(issue({ id: "seo/noindex", category: "SEO", severity: "high", fixWhere: "owner",
      title: "Page tells search engines not to index it", detail: `meta robots is "${m.robots}". The page will not appear in search results.`,
      fix: "Confirm with the owner whether this is intended; remove noindex for public pages." }, [page]));
  }
  if (!m.canonical) {
    out.push(issue({ id: "seo/canonical-missing", category: "SEO", severity: "low", fixWhere: "rebuild",
      title: "No canonical URL", detail: "A canonical link prevents duplicate-content splits between www/non-www, trailing slashes and tracking parameters.",
      fix: "Add <link rel=\"canonical\"> with the page's preferred URL." }, [page]));
  }
  if (!m.ogTitle || !m.ogImage) {
    out.push(issue({ id: "seo/social-tags", category: "SEO", severity: "low", fixWhere: "rebuild",
      title: `Missing ${[!m.ogTitle && "og:title", !m.ogImage && "og:image"].filter(Boolean).join(" and ")}`,
      detail: "Links shared on social apps and messages show a bare URL instead of a preview card.",
      fix: "Add Open Graph title, description and a 1200x630 image." }, [page]));
  }
  if (!m.hasFavicon) {
    out.push(issue({ id: "seo/favicon-missing", category: "SEO", severity: "low", fixWhere: "rebuild",
      title: "No favicon declared", detail: "Browsers and search results show a generic icon.",
      fix: "Add an SVG favicon plus a 180x180 apple-touch-icon." }, [page]));
  }
  return out;
}

export function siteSeoChecks(s: SiteFacts): Issue[] {
  const out: Issue[] = [];
  if (!s.robotsTxt.found) {
    out.push(issue({ id: "seo/robots-missing", category: "SEO", severity: "low", fixWhere: "rebuild",
      title: "No robots.txt", detail: "Crawlers fall back to defaults and cannot discover the sitemap from it.",
      fix: "Add public/robots.txt allowing crawling and pointing to the sitemap." }, [`${s.origin}/robots.txt`]));
  } else if (s.robotsTxt.disallowAll) {
    out.push(issue({ id: "seo/robots-blocks-all", category: "SEO", severity: "high", fixWhere: "owner",
      title: "robots.txt blocks the whole site", detail: "\"Disallow: /\" for all crawlers keeps the site out of search.",
      fix: "Confirm intent with the owner; allow crawling for a public site." }, [`${s.origin}/robots.txt`]));
  }
  if (!s.sitemapFound) {
    out.push(issue({ id: "seo/sitemap-missing", category: "SEO", severity: "low", fixWhere: "rebuild",
      title: "No XML sitemap found", detail: "A sitemap helps search engines find every page, especially new ones.",
      fix: "Generate sitemap.xml listing every rebuilt page and reference it from robots.txt." }, [`${s.origin}/sitemap.xml`]));
  }
  const dupes = (key: "title" | "description"): string[] => {
    const by = new Map<string, string[]>();
    for (const p of s.pages) {
      const v = p[key].trim();
      if (v) by.set(v, [...(by.get(v) ?? []), new URL(p.url).pathname]);
    }
    return [...by.entries()].filter(([, pages]) => pages.length > 1).map(([v, pages]) => `"${v.slice(0, 60)}" on ${pages.join(", ")}`);
  };
  const dt = dupes("title");
  if (dt.length) {
    out.push(issue({ id: "seo/duplicate-titles", category: "SEO", severity: "medium", fixWhere: "rebuild",
      title: "Several pages share the same title", detail: "Search engines struggle to tell the pages apart and may show the wrong one.",
      fix: "Give every page a unique title." }, dt));
  }
  const dd = dupes("description");
  if (dd.length) {
    out.push(issue({ id: "seo/duplicate-descriptions", category: "SEO", severity: "low", fixWhere: "rebuild",
      title: "Several pages share the same meta description", detail: "Duplicate snippets make results look interchangeable.",
      fix: "Write a description per page." }, dd));
  }
  return out;
}

/** The part of `text` that fits in `maxPx` at the description size, cut at a word boundary. */
export function cutAt(text: string, maxPx: number): string {
  let out = "";
  for (const word of text.split(" ")) {
    const next = out ? `${out} ${word}` : word;
    if (arialWidth(next, SERP.description.fontPx) > maxPx) break;
    out = next;
  }
  return out;
}
