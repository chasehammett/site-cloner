import { describe, expect, it } from "vitest";
import { contentChecks, copyrightYear, findPlaceholders } from "../../audit/checks/content.ts";
import { goodPage } from "../fixtures/page-facts.ts";

const NOW = new Date("2026-12-02T00:00:00Z");
const WORDS = goodPage().bodyText;

describe("findPlaceholders", () => {
  it.each([
    ["Lorem ipsum dolor sit amet", "lorem ipsum"],
    ["Our shop is coming soon!", "coming soon"],
    ["Site under construction", "under construction"],
    ["Your text here", "\"your ... here\""],
    ["Pricing: TBD", "TODO/TBD"],
    ["mail info@example.com", "example.com"],
    ["Call [insert phone]", "[insert ...]"],
    ["Call 808 555-1234", "555 phone number"],
  ])("finds %s", (text, label) => {
    expect(findPlaceholders(text)[0]).toMatch(new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
  });

  it("finds nothing in real copy", () => {
    expect(findPlaceholders("We fix cars on Maui. Call us for a quote today.")).toEqual([]);
  });
});

describe("copyrightYear", () => {
  it("reads the latest year, including ranges", () => {
    expect(copyrightYear("© 2019 Shop")).toBe(2019);
    expect(copyrightYear("Copyright 2015-2021 Shop")).toBe(2021);
    expect(copyrightYear("no year")).toBeNull();
  });
});

describe("contentChecks", () => {
  it("passes a healthy page", () => {
    expect(contentChecks(goodPage(), NOW)).toEqual([]);
  });

  it("flags placeholders, a stale copyright and a thin page", () => {
    const issues = contentChecks(goodPage({ bodyText: "Lorem ipsum. © 2020 Shop" }), NOW);
    expect(issues.map((i) => i.id)).toEqual(["content/placeholder", "content/stale-copyright", "content/thin-page"]);
    expect(issues[1].title).toBe("Copyright says 2020");
  });

  it("accepts last year's copyright", () => {
    expect(contentChecks(goodPage({ bodyText: WORDS.replace("2026", "2025") }), NOW)).toEqual([]);
  });

  it("uses the current date by default", () => {
    expect(contentChecks(goodPage())).toEqual([]);
  });
});
