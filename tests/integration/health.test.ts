import { afterAll, describe, expect, it } from "vitest";
import { buildApp } from "../../src/app.js";
import { loadConfig } from "../../src/config/env.js";

const app = buildApp({
  config: loadConfig({ NODE_ENV: "test", LOG_LEVEL: "silent" }),
});

app.get("/__test/error", () => {
  throw new Error("test failure");
});

app.get("/__test/bad-request", () => {
  const error = Object.assign(new Error("bad request"), { statusCode: 400 });
  throw error;
});

afterAll(async () => {
  await app.close();
});

describe("health endpoints", () => {
  it("returns 200 for GET /health", async () => {
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
  });

  it("returns 200 for GET /ready", async () => {
    const response = await app.inject({ method: "GET", url: "/ready" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ready" });
  });

  it("uses the centralized error handler for unexpected failures", async () => {
    const response = await app.inject({ method: "GET", url: "/__test/error" });
    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({ error: "Internal Server Error" });
  });

  it("preserves safe client error messages", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/__test/bad-request",
    });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: "bad request" });
  });
});
