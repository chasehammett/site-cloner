// Pure renderers for robots.txt and sitemap.xml.

/** sitemap.xml for routes on a production origin. Pure. */
export function renderSitemap(origin: string, routes: string[], lastmod: string): string {
  const base = origin.replace(/\/$/, "");
  const urls = routes.map((r) => `  <url>\n    <loc>${base}${r}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** robots.txt allowing everything and pointing at the sitemap. Pure. */
export function renderRobots(origin: string): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${origin.replace(/\/$/, "")}/sitemap.xml\n`;
}
