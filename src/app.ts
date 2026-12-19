import Fastify from "fastify";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Logger } from "pino";
import type { AppConfig } from "./config/env.js";
import { createLogger } from "./lib/logger.js";

const packageMetadata = JSON.parse(
  readFileSync(
    resolve(dirname(fileURLToPath(import.meta.url)), "../package.json"),
    "utf8",
  ),
) as { name: string; version: string };

export interface AppOptions {
  config: AppConfig;
  logger?: Logger;
}

export function buildApp({
  config,
  logger = createLogger(config),
}: AppOptions) {
  const app = Fastify({
    loggerInstance: logger,
    genReqId: () => crypto.randomUUID(),
  });
  app.setErrorHandler((error, request, reply) => {
    request.log.error({ err: error }, "Request failed");
    const candidateStatus: unknown =
      error instanceof Error && "statusCode" in error
        ? error.statusCode
        : undefined;
    const statusCode =
      typeof candidateStatus === "number" && candidateStatus >= 400
        ? candidateStatus
        : 500;
    const candidateMessage: unknown =
      error instanceof Error ? error.message : undefined;
    const message: string =
      typeof candidateMessage === "string"
        ? candidateMessage
        : "Request failed";
    const responseError: string =
      statusCode >= 500 ? "Internal Server Error" : message;
    void reply.status(statusCode).send({ error: responseError });
  });
  app.get("/health", () => ({ status: "ok" }));
  app.get("/ready", (_request, reply) =>
    reply.status(200).send({ status: "ready" }),
  );
  app.get("/version", () => ({
    name: packageMetadata.name,
    version: packageMetadata.version,
  }));
  return app;
}
