import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT } from "../../shared/research-paths.ts";

describe("docs/audit-checks.md", () => {
  it("documents every check id in tools/audit/checks", async () => {
    const dir = join(ROOT, "tools", "audit", "checks");
    const code = (await Promise.all((await readdir(dir)).map((f) => readFile(join(dir, f), "utf8")))).join("\n");
    const ids = [...new Set([...code.matchAll(/id: "([a-z0-9]+\/[a-z0-9-]+)"/g)].map((m) => m[1]))].sort();
    const docs = await readFile(join(ROOT, "docs", "audit-checks.md"), "utf8");
    expect(ids.length).toBeGreaterThan(40);
    expect(ids.filter((id) => !docs.includes(`\`${id}\``))).toEqual([]);
  });
});
