// `npm run export:html`: turn the plain-HTML target into a deployable folder.
// Copies html/ to dist/html/, inlines section partials, and copies only the
// captured assets the pages actually reference.

import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { ROOT } from "../shared/research-paths.ts";
import { inlinePartials, referencedSitePaths } from "./html-assets.ts";

async function files(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await files(p)));
    else out.push(p);
  }
  return out;
}

export async function exportHtml(): Promise<{ dir: string; pages: number; assets: number }> {
  const src = join(ROOT, "html");
  const dist = join(ROOT, "dist", "html");
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });

  const all = await files(src);
  const referenced = new Set<string>();
  let pages = 0;
  for (const file of all) {
    const relPath = relative(src, file);
    if (relPath.startsWith("partials/") || relPath === "README.md") continue;
    const target = join(dist, relPath);
    await mkdir(dirname(target), { recursive: true });
    if (/\.(html|css|js)$/.test(file)) {
      let text = await readFile(file, "utf8");
      if (file.endsWith(".html")) {
        text = await inlinePartials(text, (p) => readFile(join(src, p), "utf8"));
        pages++;
      }
      referencedSitePaths(text).forEach((p) => referenced.add(p));
      await writeFile(target, text);
    } else {
      await cp(file, target);
    }
  }

  // Sequences are referenced by folder; copy the whole folder.
  let assets = 0;
  for (const p of referenced) {
    const from = join(ROOT, "public", p);
    const info = await stat(from).catch(() => null);
    if (!info) {
      console.log(`  warning: ${p} is referenced but missing from public/`);
      continue;
    }
    await cp(from, join(dist, p), { recursive: true });
    assets++;
  }
  return { dir: dist, pages, assets };
}
