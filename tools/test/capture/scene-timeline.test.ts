import { describe, expect, it } from "vitest";
import { compressTimeline, sampleCount, sceneBoundaries } from "../../capture/scene-timeline.ts";

describe("compressTimeline", () => {
  it("merges consecutive samples with the same label", () => {
    const samples = [0, 0.1, 0.2, 0.3, 0.4, 0.5].map((progress, i) => ({ progress, label: ["A", "A", "", "B", "B", "B"][i] }));
    expect(compressTimeline(samples)).toEqual([
      { from: 0, to: 0.1, label: "A" },
      { from: 0.2, to: 0.2, label: "" },
      { from: 0.3, to: 0.5, label: "B" },
    ]);
  });

  it("rounds progress to three decimals", () => {
    expect(compressTimeline([{ progress: 1 / 3, label: "A" }])).toEqual([{ from: 0.333, to: 0.333, label: "A" }]);
  });
});

describe("sceneBoundaries", () => {
  it("splits transitions at their midpoint and ignores unlabelled segments", () => {
    const timeline = [
      { from: 0, to: 0.28, label: "Idea" },
      { from: 0.29, to: 0.31, label: "" },
      { from: 0.33, to: 0.72, label: "Velocity" },
      { from: 0.77, to: 1, label: "Pieces" },
    ];
    expect(sceneBoundaries(timeline)).toEqual([0.305, 0.745]);
    expect(sceneBoundaries([{ from: 0, to: 1, label: "Only" }])).toEqual([]);
  });
});

describe("sampleCount", () => {
  it("samples about every 4% of the viewport, within bounds", () => {
    expect(sampleCount(3132, 900)).toBe(87);
    expect(sampleCount(100, 900)).toBe(24);
    expect(sampleCount(100000, 900)).toBe(90);
  });
});
