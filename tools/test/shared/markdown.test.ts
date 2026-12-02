import { describe, expect, it } from "vitest";
import { bullets, formatBytes, mdTable, pct } from "../../shared/markdown.ts";

describe("formatBytes", () => {
  it("scales units", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.0 MB");
  });
});

describe("mdTable", () => {
  it("renders rows and escapes pipes and newlines", () => {
    expect(mdTable(["A", "B"], [["x|y", "line\nbreak"], [1, null]])).toBe("| A | B |\n| --- | --- |\n| x\\|y | line break |\n| 1 |  |\n");
  });

  it("says none for an empty table", () => {
    expect(mdTable(["A"], [])).toBe("_none_\n");
  });
});

describe("pct and bullets", () => {
  it("formats a ratio", () => {
    expect(pct(0.1234)).toBe("12.3%");
  });

  it("lists items or says none", () => {
    expect(bullets(["a", "b"])).toBe("- a\n- b\n");
    expect(bullets([], "nothing")).toBe("nothing\n");
  });
});
