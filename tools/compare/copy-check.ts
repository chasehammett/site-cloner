// Catch dropped or invented copy between the source and the rebuild.

/**
 * Lines of `source` text that do not appear anywhere in `local` text,
 * ignoring case and whitespace.
 */
export function missingLines(source: string, local: string, minLength = 4): string[] {
  const norm = (s: string): string => s.toLowerCase().replace(/\s+/g, " ").trim();
  const haystack = norm(local);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of source.split("\n")) {
    const line = norm(raw);
    if (line.length < minLength || seen.has(line)) continue;
    seen.add(line);
    if (!haystack.includes(line)) out.push(raw.trim());
  }
  return out;
}
