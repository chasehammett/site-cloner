import { describe, expect, it } from "vitest";
import { accessibilityChecks } from "../../audit/checks/accessibility.ts";
import { goodPage, withMeta } from "../fixtures/page-facts.ts";

const ids = (issues: { id: string }[]): string[] => issues.map((i) => i.id);
const img = goodPage().images[0];

describe("accessibilityChecks", () => {
  it("passes a healthy page", () => {
    expect(accessibilityChecks(goodPage())).toEqual([]);
  });

  it("flags images with no alt attribute but not decorative or empty-alt ones", () => {
    const page = goodPage({
      images: [
        { ...img, alt: null, src: "https://x.org/a/hero.jpg" },
        { ...img, alt: null, decorative: true },
        { ...img, alt: "" },
        { ...img, alt: null, renderedW: 1 },
      ],
    });
    const [i] = accessibilityChecks(page);
    expect(i).toMatchObject({ id: "a11y/img-alt", count: 1, where: ["/about/: hero.jpg"] });
  });

  it("reports the raw value when an image src is not a URL", () => {
    const [i] = accessibilityChecks(goodPage({ images: [{ ...img, alt: null, src: "not a url" }] }));
    expect(i.where).toEqual(["/about/: not a url"]);
  });

  it("flags unnamed links, buttons and unlabelled fields", () => {
    const page = goodPage({
      links: [{ href: "https://x.org/", rawHref: "/", name: " " }],
      controls: [{ label: "<button.menu>", name: "", tag: "button", w: 44, h: 44, inline: false }],
      fields: [{ label: '<input> placeholder="Email"', labelled: false }],
    });
    expect(ids(accessibilityChecks(page))).toEqual(["a11y/link-name", "a11y/button-name", "a11y/field-label"]);
  });

  it("flags low contrast with the measured ratio, high when below 3:1", () => {
    const page = goodPage({
      textSamples: [
        { text: "Pale", color: "rgb(170, 170, 170)", layers: ["rgb(255, 255, 255)"], fontSize: 16, fontWeight: 400, count: 1 },
        { text: "Unknown", color: "rgb(250, 250, 250)", layers: null, fontSize: 16, fontWeight: 400, count: 1 },
        { text: "Big", color: "rgb(130, 130, 130)", layers: [], fontSize: 32, fontWeight: 400, count: 1 },
        { text: "Bad color", color: "red", layers: [], fontSize: 16, fontWeight: 400, count: 1 },
      ],
    });
    const [i] = accessibilityChecks(page);
    expect(i).toMatchObject({ id: "a11y/contrast", severity: "high", count: 1 });
    expect(i.where[0]).toMatch(/"Pale" #aaaaaa on #ffffff = 2\.32:1 \(needs 4\.5:1\)/);
  });

  it("rates contrast medium when every failure is at least 3:1", () => {
    const [i] = accessibilityChecks(goodPage({
      textSamples: [{ text: "Grey", color: "rgb(130, 130, 130)", layers: ["rgb(255, 255, 255)"], fontSize: 14, fontWeight: 400, count: 1 }],
    }));
    expect(i.severity).toBe("medium");
  });

  it("checks tap target size on mobile only, exempting inline links", () => {
    const controls = [
      { label: "<a> tiny", name: "x", tag: "a", w: 20, h: 20, inline: false },
      { label: "<a> in text", name: "y", tag: "a", w: 30, h: 18, inline: true },
    ];
    expect(accessibilityChecks(goodPage({ controls }))).toEqual([]);
    const [i] = accessibilityChecks(goodPage({ controls, viewport: "mobile" }));
    expect(i).toMatchObject({ id: "a11y/target-size", count: 1, where: ["/about/: <a> tiny is 20x20"] });
  });

  it.each(["width=device-width, user-scalable=no", "width=device-width, maximum-scale=1", "user-scalable=0"])("flags disabled zoom: %s", (viewport) => {
    expect(ids(accessibilityChecks(withMeta({ viewport })))).toEqual(["a11y/zoom-disabled"]);
  });

  it("allows maximum-scale of 2 or more", () => {
    expect(accessibilityChecks(withMeta({ viewport: "width=device-width, maximum-scale=5" }))).toEqual([]);
  });

  it("flags a missing lang and duplicate ids", () => {
    expect(ids(accessibilityChecks(withMeta({ lang: "" }, { duplicateIds: ["main"] })))).toEqual(["a11y/lang-missing", "a11y/duplicate-ids"]);
  });
});
