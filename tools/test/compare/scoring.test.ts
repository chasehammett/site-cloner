import { describe, expect, it } from "vitest";
import { bandsToRegions, grade, rankSections, sectionPenalty } from "../../compare/scoring.ts";

describe("bandsToRegions", () => {
  it("merges consecutive bad bands and ranks by size x severity", () => {
    const bands = [0, 0.5, 0.5, 0, 0.2, 0, 0.9];
    expect(bandsToRegions(bands, 50, 0.15)).toEqual([
      { y0: 50, y1: 150, ratio: 0.5 },
      { y0: 300, y1: 350, ratio: 0.9 },
      { y0: 200, y1: 250, ratio: 0.2 },
    ]);
  });

  it("returns nothing for a clean page", () => {
    expect(bandsToRegions([0, 0.01], 50, 0.15)).toEqual([]);
  });
});

describe("section scoring", () => {
  it("weights height errors like pixel drift and caps at 1", () => {
    expect(sectionPenalty({ name: "a", mismatch: 0.02, heightDelta: -0.1 })).toBeCloseTo(0.12);
    expect(sectionPenalty({ name: "b", mismatch: 0.5, heightDelta: 3 })).toBe(1);
  });

  it("ranks worst first without mutating input", () => {
    const input = [
      { name: "ok", mismatch: 0.01, heightDelta: 0 },
      { name: "bad", mismatch: 0.4, heightDelta: 0 },
    ];
    expect(rankSections(input).map((s) => s.name)).toEqual(["bad", "ok"]);
    expect(input[0].name).toBe("ok");
  });

  it.each([
    [0.01, "match"],
    [0.08, "close"],
    [0.2, "drift"],
    [0.5, "broken"],
  ])("grades %s as %s", (p, g) => {
    expect(grade(p)).toBe(g);
  });
});
