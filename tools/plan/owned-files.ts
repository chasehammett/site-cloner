// Which file each section builder owns. One owner per file is what makes
// parallel building safe.

import { fileSafe, sectionComponentName } from "../shared/naming.ts";

export type Target = "next" | "html";

/** The file a section's builder owns, relative to the repo root. Pure. */
export function ownedFile(target: Target, page: string, sectionName: string): string {
  if (target === "html") return `html/partials/${page}/${fileSafe(sectionName)}.html`;
  const folder = page.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
  return `src/components/sections/${folder}/${sectionComponentName(sectionName)}.tsx`;
}
