import { describe, expect, it } from "vitest";
import { imageSize, sniffFormat } from "../../shared/sniff.ts";

const bytes = (...parts: (number[] | string)[]): Uint8Array => {
  const out: number[] = [];
  for (const p of parts) {
    if (typeof p === "string") for (const ch of p) out.push(ch.charCodeAt(0));
    else out.push(...p);
  }
  return Uint8Array.from(out);
};
const pad = (n: number): number[] => new Array(n).fill(0);

describe("sniffFormat", () => {
  it.each([
    ["png", bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]), "image"],
    ["jpg", bytes([0xff, 0xd8, 0xff, 0xe0]), "image"],
    ["gif", bytes("GIF89a"), "image"],
    ["webp", bytes("RIFF", pad(4), "WEBPVP8 "), "image"],
    ["ico", bytes([0, 0, 1, 0, 1, 0]), "image"],
    ["avif", bytes(pad(4), "ftypavif"), "image"],
    ["avif", bytes(pad(4), "ftypavis"), "image"],
    ["mov", bytes(pad(4), "ftypqt  "), "media"],
    ["mp4", bytes(pad(4), "ftypisom"), "media"],
    ["webm", bytes([0x1a, 0x45, 0xdf, 0xa3]), "media"],
    ["woff2", bytes("wOF2"), "font"],
    ["woff", bytes("wOFF"), "font"],
    ["otf", bytes("OTTO"), "font"],
    ["ttf", bytes([0, 1, 0, 0]), "font"],
    ["ttf", bytes("true"), "font"],
    ["svg", bytes('  <svg xmlns="http://www.w3.org/2000/svg">'), "image"],
    ["svg", bytes('<?xml version="1.0"?><svg>'), "image"],
    ["html", bytes("<!DOCTYPE html><html>"), "other"],
    ["html", bytes("<html><body>404</body>"), "other"],
    ["bin", bytes("hello world"), "other"],
  ])("detects %s", (format, buf, kind) => {
    expect(sniffFormat(buf)).toEqual({ format, kind });
  });

  it("treats a .png URL that returns AVIF bytes as avif", () => {
    expect(sniffFormat(bytes([0, 0, 0, 0x1c], "ftypavif")).format).toBe("avif");
  });

  it("does not call an xml file without svg an svg", () => {
    expect(sniffFormat(bytes('<?xml version="1.0"?><rss>')).format).toBe("bin");
  });
});

describe("imageSize", () => {
  it("reads PNG IHDR", () => {
    const buf = bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], pad(4), "IHDR", [0, 0, 0x05, 0xa0], [0, 0, 0x03, 0x84]);
    expect(imageSize(buf, "png")).toEqual({ width: 1440, height: 900 });
  });

  it("reads GIF logical screen", () => {
    expect(imageSize(bytes("GIF89a", [0x10, 0x00, 0x20, 0x00]), "gif")).toEqual({ width: 16, height: 32 });
  });

  it("reads WebP VP8X", () => {
    const buf = bytes("RIFF", pad(4), "WEBPVP8X", pad(8), [0x7f, 0x02, 0x00], [0xff, 0x01, 0x00], pad(4));
    expect(imageSize(buf, "webp")).toEqual({ width: 640, height: 512 });
  });

  it("reads WebP VP8L (lossless)", () => {
    // width-1 = 99, height-1 = 49 packed into 14-bit fields
    const bits = 99 | (49 << 14);
    const buf = bytes("RIFF", pad(4), "WEBPVP8L", pad(4), [0x2f, bits & 0xff, (bits >> 8) & 0xff, (bits >> 16) & 0xff, (bits >> 24) & 0xff], pad(8));
    expect(imageSize(buf, "webp")).toEqual({ width: 100, height: 50 });
  });

  it("reads WebP VP8 (lossy)", () => {
    const buf = bytes("RIFF", pad(4), "WEBPVP8 ", pad(4), pad(6), [0x20, 0x03, 0x58, 0x02], pad(4));
    expect(imageSize(buf, "webp")).toEqual({ width: 800, height: 600 });
  });

  it("returns null for an unknown WebP chunk", () => {
    expect(imageSize(bytes("RIFF", pad(4), "WEBPABCD", pad(20)), "webp")).toBeNull();
  });

  it("finds the JPEG SOF marker after other segments", () => {
    const app0 = [0xff, 0xe0, 0x00, 0x04, 0x00, 0x00];
    const dht = [0xff, 0xc4, 0x00, 0x04, 0x00, 0x00];
    const sof = [0xff, 0xc0, 0x00, 0x11, 0x08, 0x02, 0x58, 0x03, 0x20, 0x03];
    const buf = bytes([0xff, 0xd8], app0, dht, sof, pad(12));
    expect(imageSize(buf, "jpg")).toEqual({ width: 800, height: 600 });
  });

  it("returns null for corrupt JPEG data", () => {
    expect(imageSize(bytes([0xff, 0xd8, 0x00, 0x00], pad(20)), "jpg")).toBeNull();
  });

  it("returns null when a JPEG ends before any SOF marker", () => {
    expect(imageSize(bytes([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00]), "jpg")).toBeNull();
  });

  it("returns null for formats it does not parse", () => {
    expect(imageSize(bytes("<svg>"), "svg")).toBeNull();
    expect(imageSize(bytes([1, 2]), "png")).toBeNull();
  });
});
