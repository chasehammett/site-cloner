// Minimal static server, no dependencies.
//   npm run preview            serves out/ (the Next.js static export) on :4000
//   npm run dev:html           serves html/ on :3000, falling back to public/ for /sites/... assets
//   node tools/export/serve.ts --dir dist/html --port 4000

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { ROOT } from "../shared/research-paths.ts";

const arg = (name: string, fallback: string): string => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const roots = arg("dir", "out").split(",").map((d) => resolve(ROOT, d));
const port = Number(arg("port", "4000"));

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif",
  ".gif": "image/gif", ".ico": "image/x-icon", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf",
  ".otf": "font/otf", ".mp4": "video/mp4", ".webm": "video/webm",
};

async function find(path: string): Promise<string | null> {
  for (const root of roots) {
    let file = join(root, path);
    if (!file.startsWith(root)) return null;
    const info = await stat(file).catch(() => null);
    if (info?.isDirectory()) file = join(file, "index.html");
    if (await stat(file).catch(() => null)) return file;
  }
  return null;
}

createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname));
  const file = await find(path);
  if (file) {
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(await readFile(file));
    return;
  }
  const notFound = await find("/404.html");
  res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
  res.end(notFound ? await readFile(notFound) : "Not found");
}).listen(port, () => console.log(`Serving ${roots.map((r) => r.slice(ROOT.length + 1) || ".").join(" + ")} at http://localhost:${port}`));
