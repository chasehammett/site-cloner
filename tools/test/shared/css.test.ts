import { describe, expect, it } from "vitest";
import { coversBasicLatin, localFontCss, parseBreakpoints, parseFontFaces } from "../../shared/css.ts";

const CSS = `
@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: 400 700;
  font-display: swap;
  src: url(../fonts/inter-latin.woff2) format('woff2'), url("data:font/woff2;base64,AAA") format("woff2");
  unicode-range: U+0000-00FF, U+0131;
}
@font-face{font-family:"Brand Serif";src:url('https://fonts.example.com/brand.ttf')}
@font-face { font-weight: 400; }
@media (min-width: 768px) { .a { color: red } }
@media screen and (max-width:767.98px){ .b{} }
@media (min-width: 48em) { .c {} }
@media (min-width: 1024px) {}
@media print {}
`;

describe("parseFontFaces", () => {
  const faces = parseFontFaces(CSS, "https://site.com/css/main.css");

  it("resolves src URLs against the stylesheet and skips data URIs", () => {
    expect(faces[0]).toEqual({
      family: "Inter",
      weight: "400 700",
      style: "normal",
      display: "swap",
      unicodeRange: "U+0000-00FF, U+0131",
      srcs: [{ url: "https://site.com/fonts/inter-latin.woff2", format: "woff2" }],
    });
  });

  it("defaults weight and style and drops faces without family or src", () => {
    expect(faces).toHaveLength(2);
    expect(faces[1]).toMatchObject({ family: "Brand Serif", weight: "400", style: "normal", srcs: [{ url: "https://fonts.example.com/brand.ttf" }] });
  });
});

describe("parseBreakpoints", () => {
  it("counts px and em breakpoints, most used first", () => {
    expect(parseBreakpoints(CSS)).toEqual([
      { px: 768, count: 3 },
      { px: 1024, count: 1 },
    ]);
  });
});

describe("localFontCss", () => {
  it("writes local rules, dedupes, and flags uncaptured faces", () => {
    const faces = parseFontFaces(CSS, "https://site.com/css/main.css");
    const map = new Map([["https://site.com/fonts/inter-latin.woff2", "/sites/site-com/fonts/inter-latin.woff2"]]);
    const css = localFontCss([...faces, faces[0]], map);
    expect(css).toContain('src: url("/sites/site-com/fonts/inter-latin.woff2") format("woff2");');
    expect(css).toContain("unicode-range: U+0000-00FF, U+0131;");
    expect(css).toContain('/* NOT CAPTURED: "Brand Serif" 400 normal from https://fonts.example.com/brand.ttf */');
    expect(css.match(/@font-face/g)).toHaveLength(1);
  });

  it("defaults font-display and reports faces with no src at all", () => {
    const css = localFontCss(
      [
        { family: "A", weight: "400", style: "normal", srcs: [{ url: "https://a/a.woff" }] },
        { family: "B", weight: "400", style: "normal", srcs: [] },
      ],
      new Map([["https://a/a.woff", "/a.woff"]]),
    );
    expect(css).toContain('src: url("/a.woff");');
    expect(css).toContain("font-display: swap;");
    expect(css).toContain("from unknown");
  });
});

describe("coversBasicLatin", () => {
  it.each([
    [undefined, true],
    ["U+0000-00FF, U+0131", true],
    ["U+00??", true],
    ["U+0400-045F", false],
    ["U+1F00-1FFF", false],
    ["garbage", false],
  ])("%s -> %s", (range, expected) => {
    expect(coversBasicLatin(range)).toBe(expected);
  });
});
