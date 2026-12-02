// Copy that should never ship: placeholders, stale years, near-empty pages.

import { issue, type Issue, type PageFacts } from "../types.ts";

const PLACEHOLDERS: { pattern: RegExp; label: string }[] = [
  { pattern: /lorem ipsum/i, label: "lorem ipsum" },
  { pattern: /\bcoming soon\b/i, label: "coming soon" },
  { pattern: /under construction/i, label: "under construction" },
  { pattern: /your (text|title|content|company) here/i, label: "\"your ... here\"" },
  { pattern: /\b(TODO|TBD|FIXME)\b/, label: "TODO/TBD" },
  { pattern: /\bexample\.com\b/i, label: "example.com" },
  { pattern: /\[(insert|placeholder)[^\]]*\]/i, label: "[insert ...]" },
  { pattern: /\b(555)[-. ]\d{4}\b/, label: "555 phone number" },
];

/** Placeholder phrases found in the text, with a little context each. */
export function findPlaceholders(text: string): string[] {
  const found: string[] = [];
  for (const { pattern, label } of PLACEHOLDERS) {
    const m = pattern.exec(text);
    if (m) {
      const start = Math.max(0, m.index - 30);
      found.push(`${label}: "...${text.slice(start, m.index + m[0].length + 30).replace(/\s+/g, " ").trim()}..."`);
    }
  }
  return found;
}

/** Latest copyright year mentioned, or null. */
export function copyrightYear(text: string): number | null {
  const years = [...text.matchAll(/(?:©|&copy;|copyright)\s*(?:\d{4}\s*[-–]\s*)?(\d{4})/gi)].map((m) => Number(m[1]));
  return years.length ? Math.max(...years) : null;
}

export function contentChecks(f: PageFacts, now = new Date()): Issue[] {
  const out: Issue[] = [];
  const page = new URL(f.url).pathname;

  const placeholders = findPlaceholders(f.bodyText);
  if (placeholders.length) {
    out.push(issue({ id: "content/placeholder", category: "Content", severity: "high", fixWhere: "owner",
      title: "Placeholder text is live", detail: "Template or unfinished copy makes the business look abandoned.",
      fix: "Get the real copy from the owner, or remove the block." }, placeholders.map((p) => `${page}: ${p}`)));
  }

  const year = copyrightYear(f.bodyText);
  if (year !== null && year < now.getFullYear() - 1) {
    out.push(issue({ id: "content/stale-copyright", category: "Content", severity: "low", fixWhere: "rebuild",
      title: `Copyright says ${year}`, detail: "An old year suggests the site is not maintained.",
      fix: "Render the current year automatically." }, [page]));
  }

  const words = f.bodyText.split(/\s+/).filter(Boolean).length;
  if (words < 120) {
    out.push(issue({ id: "content/thin-page", category: "Content", severity: "low", fixWhere: "owner",
      title: `Only ${words} words on the page`, detail: "Very thin pages rarely rank and give visitors little reason to act.",
      fix: "Ask the owner for more substance: services, proof, answers to common questions." }, [page]));
  }
  return out;
}
