// Pure URL rules for crawling: which links are pages of this site, and
// what a sitemap lists.

const NOT_PAGES = /\.(pdf|jpe?g|png|gif|webp|avif|svg|ico|zip|rar|7z|mp4|mov|webm|mp3|wav|docx?|xlsx?|pptx?|csv|txt|xml|json|js|css|woff2?|ttf|otf)$/i;

/**
 * Canonical page URL for a link, or null if it is not a crawlable page of
 * this site (other origin, mailto/tel, files, admin and cart paths). Pure.
 */
export function pageUrl(href: string, base: string): string | null {
  let u: URL;
  try {
    u = new URL(href, base);
  } catch {
    return null;
  }
  const origin = new URL(base);
  const sameSite = u.hostname.replace(/^www\./, "") === origin.hostname.replace(/^www\./, "");
  if (!/^https?:$/.test(u.protocol) || !sameSite) return null;
  if (NOT_PAGES.test(u.pathname)) return null;
  if (/\/(wp-admin|wp-login|admin|login|logout|cart|checkout|account|feed)(\/|$)/i.test(u.pathname)) return null;
  u.hash = "";
  u.search = "";
  u.protocol = origin.protocol;
  u.hostname = origin.hostname;
  return u.href;
}

/** <loc> entries from a sitemap or sitemap index. Pure. */
export function sitemapLocs(xml: string): string[] {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1].replace(/&amp;/g, "&"));
}
