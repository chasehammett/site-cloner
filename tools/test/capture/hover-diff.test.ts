import { describe, expect, it } from "vitest";
import { styleChanges } from "../../capture/hover-diff.ts";

describe("styleChanges", () => {
  it("lists only properties whose value changed", () => {
    expect(styleChanges(
      { color: "rgb(0, 0, 0)", "background-color": "rgb(255, 255, 255)", opacity: "1" },
      { color: "rgb(0, 0, 255)", "background-color": "rgb(255, 255, 255)" },
    )).toEqual([{ prop: "color", from: "rgb(0, 0, 0)", to: "rgb(0, 0, 255)" }]);
  });
});
