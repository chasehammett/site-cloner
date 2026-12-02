import { describe, expect, it } from "vitest";
import { arialWidth } from "../../audit/text-width.ts";
import { cutAt } from "../../audit/checks/seo.ts";

describe("arialWidth", () => {
  it("matches Arial metrics (checked against Liberation Sans with PIL)", () => {
    const d = "SEO, generative engine optimization (GEO), and digital marketing from Kīhei Tech Co. Start with a $100 search and conversion audit or a scoped search improvement.";
    expect(arialWidth(d, 13)).toBe(962);
    expect(arialWidth("W", 1000)).toBe(944);
    expect(arialWidth("i", 1000)).toBe(222);
  });

  it("handles curly quotes, dashes, accents and unknown characters", () => {
    expect(arialWidth("’—", 1000)).toBe(1222);
    expect(arialWidth("é", 1000)).toBe(556);
    expect(arialWidth("Ω", 1000)).toBe(556);
  });
});

describe("cutAt", () => {
  it("keeps whole words that fit", () => {
    expect(cutAt("one two three", arialWidth("one two", 13))).toBe("one two");
    expect(cutAt("toolongword", 5)).toBe("");
  });
});
