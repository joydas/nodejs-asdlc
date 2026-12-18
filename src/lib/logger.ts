import pino from "pino";
import type { AppConfig } from "../config/env.js";

export function createLogger(
  config: Pick<AppConfig, "LOG_LEVEL" | "NODE_ENV">,
) {
  return pino({
    level: config.LOG_LEVEL,
    base: { service: "node-service-template", environment: config.NODE_ENV },
    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        "*.password",
        "*.token",
      ],
      censor: "[REDACTED]",
    },
  });
}
