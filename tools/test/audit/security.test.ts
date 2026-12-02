import { describe, expect, it } from "vitest";
import { compareVersions, securityChecks, siteSecurityChecks } from "../../audit/checks/security.ts";
import { goodPage, goodSite } from "../fixtures/page-facts.ts";

const ids = (issues: { id: string }[]): string[] => issues.map((i) => i.id);

describe("compareVersions", () => {
  it.each([
    ["3.4.1", "3.5.0", -1],
    ["3.5.0", "3.5.0", 0],
    ["3.10.0", "3.9.9", 1],
    ["1.12.4-aem", "3.5.0", -1],
    ["4", "4.0.0", 0],
  ])("%s vs %s", (a, b, expected) => {
    expect(compareVersions(a, b)).toBe(expected);
  });
});

describe("securityChecks", () => {
  it("passes a healthy page", () => {
    expect(securityChecks(goodPage())).toEqual([]);
  });

  it("flags plain HTTP and skips header checks there", () => {
    const issues = securityChecks(goodPage({ url: "http://shop.example.org/about/", headers: {} }));
    expect(ids(issues)).toEqual(["sec/no-https"]);
  });

  it("flags mixed content and insecure forms", () => {
    const issues = securityChecks(goodPage({
      resources: [{ url: "http://cdn.example.org/a.js", type: "script", bytes: 1, status: 200 }],
      forms: [{ action: "http://shop.example.org/send", method: "post" }],
    }));
    expect(ids(issues)).toEqual(["sec/mixed-content", "sec/insecure-form"]);
  });

  it("lists missing headers; HSTS missing makes it medium", () => {
    const [low] = securityChecks(goodPage({ headers: { "strict-transport-security": "max-age=1" } }));
    expect(low).toMatchObject({ id: "sec/headers", severity: "low" });
    expect(low.title).toBe("Missing security headers: X-Content-Type-Options, Content-Security-Policy, Referrer-Policy, X-Frame-Options or CSP frame-ancestors");
    const [medium] = securityChecks(goodPage({ headers: {} }));
    expect(medium.severity).toBe("medium");
  });

  it("accepts X-Frame-Options in place of frame-ancestors", () => {
    const headers = { ...goodPage().headers, "content-security-policy": "default-src 'self'", "x-frame-options": "DENY" };
    expect(securityChecks(goodPage({ headers }))).toEqual([]);
  });

  it.each([
    ["jQuery", "1.12.4", true],
    ["jQuery", "3.5.0", false],
    ["Bootstrap", "3.3.7", true],
    ["Bootstrap", "4.1.0", true],
    ["Bootstrap", "4.3.1", false],
    ["Bootstrap", "5.3.0", false],
  ])("%s %s vulnerable: %s", (name, version, vulnerable) => {
    const issues = securityChecks(goodPage({ libraries: [{ name, version }] }));
    expect(ids(issues)).toEqual(vulnerable ? ["sec/vulnerable-library"] : []);
  });
});

describe("siteSecurityChecks", () => {
  it("flags http:// that does not redirect, and nothing otherwise", () => {
    expect(siteSecurityChecks(goodSite())).toEqual([]);
    expect(siteSecurityChecks(goodSite({ httpRedirectsToHttps: null }))).toEqual([]);
    const [i] = siteSecurityChecks(goodSite({ httpRedirectsToHttps: false }));
    expect(i).toMatchObject({ id: "sec/http-redirect", where: ["http://shop.example.org"] });
  });
});
