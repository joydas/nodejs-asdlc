import { describe, expect, it } from "vitest";
import { createLogger } from "../../src/lib/logger.js";

describe("createLogger", () => {
  it("creates a structured logger with the configured level", () => {
    const logger = createLogger({ LOG_LEVEL: "silent", NODE_ENV: "test" });
    expect(logger.level).toBe("silent");
    expect(logger.bindings()).toMatchObject({
      service: "node-service-template",
      environment: "test",
    });
    logger.flush();
  });
});
