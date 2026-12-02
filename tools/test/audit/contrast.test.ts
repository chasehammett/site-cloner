import { describe, expect, it } from "vitest";
import { contrastRatio, effectiveBackground, isLargeText, over, parseColor, requiredRatio, toHex } from "../../audit/contrast.ts";

describe("parseColor", () => {
  it("parses rgb, rgba and slash syntax", () => {
    expect(parseColor("rgb(1, 2, 3)")).toEqual({ r: 1, g: 2, b: 3, a: 1 });
    expect(parseColor("rgba(1, 2, 3, 0.5)")).toEqual({ r: 1, g: 2, b: 3, a: 0.5 });
    expect(parseColor("rgb(1 2 3 / 50%)")).toEqual({ r: 1, g: 2, b: 3, a: 0.5 });
    expect(parseColor("red")).toBeNull();
  });
});

describe("compositing", () => {
  it("blends a translucent color over an opaque one", () => {
    expect(over({ r: 0, g: 0, b: 0, a: 0.5 }, { r: 255, g: 255, b: 255, a: 1 })).toEqual({ r: 127.5, g: 127.5, b: 127.5, a: 1 });
  });

  it("composites layers outward over a white page, ignoring transparent and unparseable ones", () => {
    expect(effectiveBackground([])).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(toHex(effectiveBackground(["rgba(0, 0, 0, 0.5)", "rgb(0, 0, 255)", "rgba(9, 9, 9, 0)", "bogus"]))).toBe("#000080");
  });
});

describe("contrastRatio", () => {
  it("matches the WCAG reference values", () => {
    const black = { r: 0, g: 0, b: 0, a: 1 };
    const white = { r: 255, g: 255, b: 255, a: 1 };
    expect(contrastRatio(black, white)).toBeCloseTo(21, 5);
    expect(contrastRatio(white, white)).toBeCloseTo(1, 5);
    expect(contrastRatio({ r: 118, g: 118, b: 118, a: 1 }, white)).toBeCloseTo(4.54, 2);
  });

  it("blends translucent text over its background first", () => {
    const white = { r: 255, g: 255, b: 255, a: 1 };
    expect(contrastRatio({ r: 0, g: 0, b: 0, a: 0.5 }, white)).toBeCloseTo(contrastRatio({ r: 127.5, g: 127.5, b: 127.5, a: 1 }, white), 5);
  });
});

describe("large text thresholds", () => {
  it.each([
    [24, 400, true, 3],
    [19, 700, true, 3],
    [19, 400, false, 4.5],
    [16, 700, false, 4.5],
  ])("%spx weight %s", (size, weight, large, ratio) => {
    expect(isLargeText(size, weight)).toBe(large);
    expect(requiredRatio(size, weight)).toBe(ratio);
  });
});
