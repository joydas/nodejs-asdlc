import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const rulesetPath = fileURLToPath(
  new URL("../../.github/rulesets/main-protection.json", import.meta.url),
);
const forbiddenKeys = new Set([
  "id",
  "source",
  "source_type",
  "created_at",
  "updated_at",
  "_links",
  "node_id",
  "bypass_actors",
]);

function collectKeys(value: unknown, keys: string[] = []): string[] {
  if (Array.isArray(value)) {
    for (const item of value) collectKeys(item, keys);
  } else if (value !== null && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      keys.push(key);
      collectKeys(child, keys);
    }
  }
  return keys;
}

describe("main protection ruleset JSON", () => {
  it("contains only portable ruleset configuration with the intended main-branch policy", async () => {
    const ruleset = JSON.parse(await readFile(rulesetPath, "utf8")) as {
      name: string;
      target: string;
      enforcement: string;
      conditions: { ref_name: { include: string[] } };
      rules: { type: string; parameters?: Record<string, unknown> }[];
    };

    expect(
      collectKeys(ruleset).filter((key) => forbiddenKeys.has(key)),
    ).toEqual([]);
    expect(ruleset).toMatchObject({
      name: "main-protection",
      target: "branch",
      enforcement: "active",
    });
    expect(ruleset.conditions.ref_name.include).toContain("refs/heads/main");
    expect(ruleset.rules.map((rule) => rule.type).sort()).toEqual(
      [
        "deletion",
        "non_fast_forward",
        "pull_request",
        "required_linear_history",
        "required_status_checks",
      ].sort(),
    );

    const pullRequestRule = ruleset.rules.find(
      (rule) => rule.type === "pull_request",
    );
    expect(pullRequestRule?.parameters?.allowed_merge_methods).toEqual([
      "squash",
    ]);

    const statusChecksRule = ruleset.rules.find(
      (rule) => rule.type === "required_status_checks",
    );
    expect(statusChecksRule?.parameters).toMatchObject({
      strict_required_status_checks_policy: true,
    });
    expect(statusChecksRule?.parameters?.required_status_checks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ context: "ci-gate" }),
        expect.objectContaining({ context: "pr-title" }),
      ]),
    );
  });
});
