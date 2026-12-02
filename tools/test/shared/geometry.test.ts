import { describe, expect, it } from "vitest";
import { namesAt, scrollStops } from "../../shared/geometry.ts";

describe("namesAt", () => {
  it("names the sections overlapping a span", () => {
    const sections = [
      { name: "s01 Header", x: 0, y: 0, w: 100, h: 80 },
      { name: "s02 Hero", x: 0, y: 80, w: 100, h: 500 },
      { name: "s03 Footer", x: 0, y: 580, w: 100, h: 200 },
    ];
    expect(namesAt(50, 100, sections)).toEqual(["s01 Header", "s02 Hero"]);
    expect(namesAt(800, 900, sections)).toEqual([]);
  });
});

describe("scrollStops", () => {
  it("steps one viewport at a time and ends at the bottom", () => {
    expect(scrollStops(2500, 900, 16, 12000)).toEqual([0, 900, 1600]);
  });

  it("returns a single stop for a page shorter than the viewport", () => {
    expect(scrollStops(500, 900, 16, 12000)).toEqual([0]);
  });

  it("caps the number of frames and the height", () => {
    expect(scrollStops(100000, 1000, 4, 12000)).toEqual([0, 1000, 2000, 11000]);
  });
});
