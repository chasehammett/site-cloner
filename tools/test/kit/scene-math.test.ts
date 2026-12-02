import { describe, expect, it } from "vitest";
import { activeScene, curveAt } from "../../../src/components/clone-kit/scene-math.ts";
import { simplifyCurve } from "../../capture/scene-timeline.ts";

describe("activeScene", () => {
  it("counts the boundaries passed", () => {
    expect(activeScene(0, [0.122, 0.657])).toBe(0);
    expect(activeScene(0.122, [0.122, 0.657])).toBe(1);
    expect(activeScene(0.9, [0.122, 0.657])).toBe(2);
  });
});

describe("curveAt", () => {
  const fade: [number, number][] = [[0, 1], [0.3, 1], [0.4, 0]];
  it("interpolates between points and holds outside them", () => {
    expect(curveAt(fade, 0.35)).toBeCloseTo(0.5);
    expect(curveAt(fade, -1)).toBe(1);
    expect(curveAt(fade, 0.9)).toBe(0);
    expect(curveAt([[0.5, 0], [0.5, 1]], 0.5)).toBe(0);
    expect(curveAt([[0, 0], [0.5, 0], [0.5, 1]], 0.5)).toBe(0);
    expect(curveAt([], 0.5)).toBe(1);
  });
});

describe("simplifyCurve", () => {
  it("keeps the corners of a fade and drops the flat and straight parts", () => {
    const pts: [number, number][] = Array.from({ length: 11 }, (_, i) => [i / 10, i <= 3 ? 1 : i >= 5 ? 0 : 0.5]);
    expect(simplifyCurve(pts)).toEqual([[0, 1], [0.3, 1], [0.5, 0], [1, 0]]); // (0.4, 0.5) lies on the line
  });

  it("returns short curves unchanged (rounded)", () => {
    expect(simplifyCurve([[0, 1], [1 / 3, 0.12345]])).toEqual([[0, 1], [0.333, 0.123]]);
  });

  it("handles repeated progress values", () => {
    expect(simplifyCurve([[0, 1], [0.5, 1], [0.5, 0], [1, 0]])).toEqual([[0, 1], [0.5, 1], [0.5, 0], [1, 0]]);
  });
});
