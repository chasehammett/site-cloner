import { describe, expect, it } from "vitest";
import { ownedFile } from "../../plan/owned-files.ts";

describe("ownedFile", () => {
  it("gives each section its own component file (Next.js)", () => {
    expect(ownedFile("next", "home", "s02 Good ideas. Made real.")).toBe("src/components/sections/home/S02GoodIdeasMade.tsx");
    expect(ownedFile("next", "services-websites", "s01 header")).toBe("src/components/sections/servicesWebsites/S01Header.tsx");
  });

  it("gives each section its own partial (plain HTML)", () => {
    expect(ownedFile("html", "home", "s03 What do you want?")).toBe("html/partials/home/s03-what-do-you-want.html");
  });
});
