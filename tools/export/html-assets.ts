// Pure helpers for the HTML export: which captured assets a page uses, and
// stitching section partials into a page.

/** "/sites/..." asset paths referenced by HTML, CSS or JS text. Pure. */
export function referencedSitePaths(text: string): string[] {
  const found = new Set<string>();
  for (const m of text.matchAll(/["'(\s,=]\/sites\/[^"'()\s,]+/g)) found.add(m[0].slice(1).split(/[?#]/)[0]);
  return [...found];
}

/** Replace <!-- include partials/x.html --> markers with the partial's contents. Pure given a reader. */
export async function inlinePartials(html: string, read: (path: string) => Promise<string>): Promise<string> {
  const pattern = /<!--\s*include\s+([^\s]+)\s*-->/g;
  let out = html;
  for (const m of html.matchAll(pattern)) out = out.replace(m[0], (await read(m[1])).trim());
  return out;
}
