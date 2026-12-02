// Identify files by their bytes, not their URL or Content-Type header.
// CDNs routinely serve AVIF from ".png" URLs, and a 200 response can be an
// HTML error page; both silently break a clone if trusted.

export type AssetKind = "image" | "font" | "media" | "css" | "other";

export interface Sniffed {
  format: string; // file extension to use locally, e.g. "webp"
  kind: AssetKind;
}

const ascii = (buf: Uint8Array, start: number, end: number): string =>
  String.fromCharCode(...buf.subarray(start, end));

const startsWith = (buf: Uint8Array, bytes: number[], offset = 0): boolean =>
  buf.length >= offset + bytes.length && bytes.every((b, i) => buf[offset + i] === b);

export function sniffFormat(buf: Uint8Array): Sniffed {
  if (startsWith(buf, [0x89, 0x50, 0x4e, 0x47])) return { format: "png", kind: "image" };
  if (startsWith(buf, [0xff, 0xd8, 0xff])) return { format: "jpg", kind: "image" };
  if (startsWith(buf, [0x47, 0x49, 0x46, 0x38])) return { format: "gif", kind: "image" };
  if (ascii(buf, 0, 4) === "RIFF" && ascii(buf, 8, 12) === "WEBP") return { format: "webp", kind: "image" };
  if (startsWith(buf, [0x00, 0x00, 0x01, 0x00])) return { format: "ico", kind: "image" };
  if (ascii(buf, 4, 8) === "ftyp") {
    const brand = ascii(buf, 8, 12);
    if (brand === "avif" || brand === "avis") return { format: "avif", kind: "image" };
    if (brand.startsWith("qt")) return { format: "mov", kind: "media" };
    return { format: "mp4", kind: "media" };
  }
  if (startsWith(buf, [0x1a, 0x45, 0xdf, 0xa3])) return { format: "webm", kind: "media" };
  if (ascii(buf, 0, 4) === "wOF2") return { format: "woff2", kind: "font" };
  if (ascii(buf, 0, 4) === "wOFF") return { format: "woff", kind: "font" };
  if (ascii(buf, 0, 4) === "OTTO") return { format: "otf", kind: "font" };
  if (startsWith(buf, [0x00, 0x01, 0x00, 0x00]) || ascii(buf, 0, 4) === "true") return { format: "ttf", kind: "font" };

  const head = new TextDecoder().decode(buf.subarray(0, 1024)).trimStart().toLowerCase();
  if (head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"))) return { format: "svg", kind: "image" };
  if (head.startsWith("<!doctype html") || head.startsWith("<html")) return { format: "html", kind: "other" };
  return { format: "bin", kind: "other" };
}

export interface Size {
  width: number;
  height: number;
}

const u16be = (b: Uint8Array, o: number): number => (b[o] << 8) | b[o + 1];
const u16le = (b: Uint8Array, o: number): number => b[o] | (b[o + 1] << 8);
const u24le = (b: Uint8Array, o: number): number => b[o] | (b[o + 1] << 8) | (b[o + 2] << 16);
const u32be = (b: Uint8Array, o: number): number => ((b[o] << 24) >>> 0) + (b[o + 1] << 16) + (b[o + 2] << 8) + b[o + 3];

/** Intrinsic pixel size for raster formats; null when unknown or unparseable. */
export function imageSize(buf: Uint8Array, format: string): Size | null {
  if (format === "png" && buf.length >= 24) return { width: u32be(buf, 16), height: u32be(buf, 20) };
  if (format === "gif" && buf.length >= 10) return { width: u16le(buf, 6), height: u16le(buf, 8) };
  if (format === "webp" && buf.length >= 30) {
    const chunk = ascii(buf, 12, 16);
    if (chunk === "VP8X") return { width: u24le(buf, 24) + 1, height: u24le(buf, 27) + 1 };
    if (chunk === "VP8L") {
      const bits = buf[21] | (buf[22] << 8) | (buf[23] << 16) | (buf[24] << 24);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (chunk === "VP8 ") return { width: u16le(buf, 26) & 0x3fff, height: u16le(buf, 28) & 0x3fff };
    return null;
  }
  if (format === "jpg") {
    let o = 2;
    while (o + 9 < buf.length) {
      if (buf[o] !== 0xff) return null;
      const marker = buf[o + 1];
      const len = u16be(buf, o + 2);
      // SOF0..SOF15 except DHT(C4), JPG(C8), DAC(CC)
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { width: u16be(buf, o + 7), height: u16be(buf, o + 5) };
      }
      o += 2 + len;
    }
    return null;
  }
  return null;
}
