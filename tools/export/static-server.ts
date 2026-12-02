// Dependency-free static file server used by preview, dev:html and mirror-serve.

import { createServer, type Server } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { inlinePartials } from "./html-assets.ts";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".gif": "image/gif", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf", ".mp4": "video/mp4", ".webm": "video/webm",
  ".wasm": "application/wasm",
};

export interface ServerOptions {
  roots: string[]; // absolute folders, searched in order
  port: number;
  includes?: boolean; // resolve <!-- include partials/... --> in HTML from the first root
  onMissing?: (path: string) => Promise<Buffer | null>; // last chance before a 404 (mirror --fill)
}

async function find(roots: string[], path: string): Promise<string | null> {
  for (const root of roots) {
    let file = join(root, path);
    if (!file.startsWith(root)) return null;
    const info = await stat(file).catch(() => null);
    if (info?.isDirectory()) file = join(file, "index.html");
    if (await stat(file).catch(() => null)) return file;
  }
  return null;
}

export function startStaticServer({ roots, port, includes = false, onMissing }: ServerOptions): Promise<Server> {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname));
    const file = await find(roots, path);
    if (file) {
      res.writeHead(200, { "content-type": TYPES[extname(file).toLowerCase()] ?? "application/octet-stream" });
      if (includes && file.endsWith(".html")) {
        res.end(await inlinePartials(await readFile(file, "utf8"), (p) => readFile(join(roots[0], p), "utf8").catch(() => `<!-- missing ${p} -->`)));
      } else {
        res.end(await readFile(file));
      }
      return;
    }
    const filled = onMissing ? await onMissing(path) : null;
    if (filled) {
      res.writeHead(200, { "content-type": TYPES[extname(path).toLowerCase()] ?? "application/octet-stream" });
      res.end(filled);
      return;
    }
    const notFound = await find(roots, "/404.html");
    res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
    res.end(notFound ? await readFile(notFound) : "Not found");
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}
