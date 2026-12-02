import { describe, expect, it } from "vitest";
import { missingLines } from "../../compare/copy-check.ts";

describe("missingLines", () => {
  it("lists source lines absent from the local text, ignoring case and spacing", () => {
    const source = "Welcome Home\nCall   us today\nCall us today\nok\nPricing starts at $1,000";
    expect(missingLines(source, "welcome home\ncall us today")).toEqual(["Pricing starts at $1,000"]);
  });

  it("respects the minimum length", () => {
    expect(missingLines("abc\nabcdef", "", 4)).toEqual(["abcdef"]);
  });
});
