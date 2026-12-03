// Every view here must resolve each @statewalker/shared-* package to the same copy as the
// @statewalker packages it depends on. Two copies of shared-commands give two command buses:
// adapters are looked up by constructor identity, so a view's commands reach no handler.
import { existsSync, readdirSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const packagesDir = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
// The AI views stay on the 0.8 line on purpose (the `ai-legacy` catalog, removed by #53).
const legacy = new Set(["ai-config.view.react", "ai-local-models.view.react"]);

function scopeDir(pkgDir: string): string {
  return join(pkgDir, "node_modules", "@statewalker");
}

function mismatches(pkg: string): string[] {
  const scope = scopeDir(join(packagesDir, pkg));
  if (!existsSync(scope)) return [];
  const names = readdirSync(scope);
  const shared = names.filter((n) => n.startsWith("shared-"));
  const out: string[] = [];
  for (const dep of names.filter((n) => !n.startsWith("shared-"))) {
    // A dependency's own dependencies sit beside it in pnpm's virtual store.
    const depScope = dirname(realpathSync(join(scope, dep)));
    for (const s of shared) {
      const theirs = join(depScope, s);
      if (!existsSync(theirs)) continue;
      if (realpathSync(theirs) !== realpathSync(join(scope, s))) {
        out.push(`${pkg}: @statewalker/${s} differs from the copy @statewalker/${dep} uses`);
      }
    }
  }
  return out;
}

describe("one copy of each @statewalker/shared-* package", () => {
  const pkgs = readdirSync(packagesDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(packagesDir, e.name, "package.json")))
    .map((e) => e.name)
    .filter((n) => !legacy.has(n));

  it("covers the views", () => {
    expect(pkgs).toContain("explorer.view.react");
  });

  it.each(pkgs)("%s shares its dependencies' copies", (pkg) => {
    expect(mismatches(pkg)).toEqual([]);
  });
});
