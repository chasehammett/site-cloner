// Pixel comparison, run inside a blank browser page: both screenshots are
// decoded onto canvases and compared there, so no image library is needed.
// inPageDiff is serialised by page.evaluate and must stay self-contained.

import type { Box } from "../shared/geometry.ts";

export interface DiffArgs {
  a: string;
  b: string;
  pairs: { name: string; a: Box; b: Box }[];
  band: number;
  worst: number;
  scale: number;
}

export interface DiffOut {
  page: { mismatch: number; bands: number[]; width: number; heightA: number; heightB: number };
  sections: { name: string; mismatch: number; heightDelta: number; clipped: boolean }[];
  sideBySide: string;
  crops: { name: string; png: string }[];
}

/** Runs inside a blank page: decode both screenshots on canvases and compare pixels. Self-contained. */
export async function inPageDiff(args: DiffArgs): Promise<DiffOut> {
  const load = async (src: string) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0);
    return { c, ctx, w: img.width, h: img.height };
  };
  const A = await load(args.a);
  const B = await load(args.b);

  const diffCanvas = (w: number, h: number, mask: Uint8Array | null, ax: number, ay: number) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, w);
    c.height = Math.max(1, h);
    const x = c.getContext("2d")!;
    x.filter = "grayscale(1) opacity(0.25)";
    x.drawImage(A.c, ax, ay, w, h, 0, 0, w, h);
    x.filter = "none";
    if (mask) {
      const overlay = x.createImageData(w, h);
      for (let i = 0; i < mask.length; i++) if (mask[i]) { overlay.data[i * 4] = 230; overlay.data[i * 4 + 3] = 255; }
      const o = document.createElement("canvas");
      o.width = w; o.height = h;
      o.getContext("2d")!.putImageData(overlay, 0, 0);
      x.drawImage(o, 0, 0);
    }
    return c;
  };

  const compareRect = (ax: number, ay: number, bx: number, by: number, w: number, h: number, wantMask: boolean) => {
    if (w <= 0 || h <= 0) return { mismatch: 1, bands: [] as number[], mask: null as Uint8Array | null };
    const da = A.ctx.getImageData(ax, ay, w, h).data;
    const db = B.ctx.getImageData(bx, by, w, h).data;
    const mask = wantMask ? new Uint8Array(w * h) : null;
    const bands: number[] = [];
    let bad = 0;
    let bandBad = 0;
    let bandRows = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]);
        if (d > 60) { bad++; bandBad++; if (mask) mask[y * w + x] = 1; }
      }
      bandRows++;
      if (bandRows === args.band || y === h - 1) { bands.push(bandBad / (bandRows * w)); bandBad = 0; bandRows = 0; }
    }
    return { mismatch: bad / (w * h), bands, mask };
  };

  // Whole page.
  const pw = Math.min(A.w, B.w);
  const ph = Math.min(A.h, B.h);
  const whole = compareRect(0, 0, 0, 0, pw, ph, true);
  const pageDiff = diffCanvas(pw, ph, whole.mask, 0, 0);
  const s = args.scale;
  const sbs = document.createElement("canvas");
  sbs.width = Math.round((A.w + B.w + pw + 40) * s);
  sbs.height = Math.round(Math.max(A.h, B.h) * s);
  const sx = sbs.getContext("2d")!;
  sx.fillStyle = "#fff";
  sx.fillRect(0, 0, sbs.width, sbs.height);
  sx.drawImage(A.c, 0, 0, A.w * s, A.h * s);
  sx.drawImage(B.c, (A.w + 20) * s, 0, B.w * s, B.h * s);
  sx.drawImage(pageDiff, (A.w + B.w + 40) * s, 0, pw * s, ph * s);

  // Sections.
  const sections: DiffOut["sections"] = [];
  const masks = new Map<string, { a: Box; b: Box; w: number; h: number; mask: Uint8Array | null }>();
  for (const p of args.pairs) {
    const w = Math.min(p.a.w, p.b.w, A.w - p.a.x, B.w - p.b.x);
    const h = Math.min(p.a.h, p.b.h, A.h - p.a.y, B.h - p.b.y);
    const clipped = p.a.y + p.a.h > A.h || p.b.y + p.b.h > B.h;
    const r = compareRect(p.a.x, p.a.y, p.b.x, p.b.y, w, h, true);
    sections.push({ name: p.name, mismatch: r.mismatch, heightDelta: p.a.h ? (p.b.h - p.a.h) / p.a.h : 1, clipped });
    masks.set(p.name, { a: p.a, b: p.b, w, h, mask: r.mask });
  }
  const penalty = (x: DiffOut["sections"][number]) => Math.min(1, x.mismatch + Math.min(1, Math.abs(x.heightDelta)));
  const worst = [...sections].sort((x, y) => penalty(y) - penalty(x)).slice(0, args.worst).filter((x) => penalty(x) > 0.03);
  const crops = worst.map((x) => {
    const m = masks.get(x.name)!;
    const c = document.createElement("canvas");
    const H = Math.max(m.a.h, m.b.h, 1);
    c.width = Math.round((m.a.w + m.b.w + Math.max(m.w, 1) + 40) * s);
    c.height = Math.round(H * s);
    const cx = c.getContext("2d")!;
    cx.fillStyle = "#fff";
    cx.fillRect(0, 0, c.width, c.height);
    cx.drawImage(A.c, m.a.x, m.a.y, m.a.w, m.a.h, 0, 0, m.a.w * s, m.a.h * s);
    cx.drawImage(B.c, m.b.x, m.b.y, m.b.w, m.b.h, (m.a.w + 20) * s, 0, m.b.w * s, m.b.h * s);
    cx.drawImage(diffCanvas(m.w, m.h, m.mask, m.a.x, m.a.y), (m.a.w + m.b.w + 40) * s, 0, m.w * s, m.h * s);
    return { name: x.name, png: c.toDataURL("image/png") };
  });

  return {
    page: { mismatch: whole.mismatch, bands: whole.bands, width: pw, heightA: A.h, heightB: B.h },
    sections,
    sideBySide: sbs.toDataURL("image/png"),
    crops,
  };
}
