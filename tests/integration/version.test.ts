import { readFile } from "node:fs/promises";
import { afterAll, describe, expect, it } from "vitest";
import { buildApp } from "../../src/app.js";
import { loadConfig } from "../../src/config/env.js";

const packageMetadata = JSON.parse(
  await readFile(new URL("../../package.json", import.meta.url), "utf8"),
) as { name: string; version: string };

const app = buildApp({
  config: loadConfig({ NODE_ENV: "test", LOG_LEVEL: "silent" }),
});

afterAll(async () => {
  await app.close();
});

describe("GET /version", () => {
  it("returns only the service package name and version", async () => {
    const response = await app.inject({ method: "GET", url: "/version" });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toContain("application/json");
    expect(response.json()).toEqual({
      name: packageMetadata.name,
      version: packageMetadata.version,
    });
    expect(Object.keys(response.json()).sort()).toEqual(["name", "version"]);
  });
});
