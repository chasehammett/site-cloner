// Pure rules for the offline mirror: where each URL is stored, and how
// absolute links to the site are made relative so the copy runs anywhere.

const TEXT = /\.(html?|css|m?js|json|svg|xml|txt|webmanifest|map)$/i;

const sameSite = (a: URL, b: URL): boolean => a.hostname.replace(/^www\./, "") === b.hostname.replace(/^www\./, "");

/**
 * File path inside the mirror for a URL of the mirrored site, or null for
 * other sites. Pages become folder/index.html so /about and /about/ both work.
 */
export function mirrorPath(url: string, origin: string, isDocument: boolean): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol) || !sameSite(u, new URL(origin))) return null;
  let path = decodeURIComponent(u.pathname).replace(/\/{2,}/g, "/");
  if (path.split("/").some((seg) => seg === "..")) return null;
  if (path.endsWith("/")) path += "index.html";
  else if (isDocument && !/\.[a-z0-9]{1,6}$/i.test(path)) path += "/index.html";
  return path.replace(/^\//, "");
}

export function isText(path: string, contentType = ""): boolean {
  return TEXT.test(path) || /^(text\/|application\/(javascript|json|xml|manifest))/i.test(contentType);
}

/** Make absolute URLs to the site root-relative ("https://www.site.com/a" -> "/a"), for http/https and www/non-www. */
export function rewriteOrigins(text: string, origin: string): string {
  const host = new URL(origin).hostname.replace(/^www\./, "").replace(/\./g, "\\.");
  // A bare origin ("https://site.com") becomes "/"; one followed by a path just loses the origin.
  return text.replace(new RegExp(`(?:https?:)?\\/\\/(?:www\\.)?${host}(?=[/"'\\s)?#]|$)`, "gi"), (m, offset: number, all: string) => (all[offset + m.length] === "/" ? "" : "/"));
}
