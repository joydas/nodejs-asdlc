import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("metrics CLI fixture mode", () => {
  it("renders insufficient-data and no-incidents wording offline", () => {
    const directory = mkdtempSync(join(tmpdir(), "delivery-metrics-"));
    const fixtures: Record<string, unknown[]> = {
      "pull-requests.json": [],
      "commits.json": [],
      "incidents.json": [],
      "workflow-runs.json": [],
    };
    try {
      for (const [name, records] of Object.entries(fixtures)) {
        writeFileSync(join(directory, name), JSON.stringify(records), "utf8");
      }
      const result = spawnSync(
        process.execPath,
        [
          resolve("scripts/metrics.mjs"),
          "--repo",
          "fixture/repo",
          "--since",
          "2000-01-01",
          "--fixtures",
          directory,
        ],
        { encoding: "utf8" },
      );
      expect(result.status).toBe(0);
      expect(result.stdout).toContain("insufficient data (n=0)");
      expect(result.stdout).toContain("no incidents in range (n=0)");
      expect(result.stdout).toContain(
        "| Agent review rounds median | insufficient data (n=0) | 0 |",
      );
      expect(result.stdout).toContain(
        "| Agent review rounds p85 | insufficient data (n=0) | 0 |",
      );
      const now = new Date();
      const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
      ].join("-");
      expect(result.stdout).toContain(`to ${today}`);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
