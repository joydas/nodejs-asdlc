import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: [
        "src/app.ts",
        "src/config/env.ts",
        "src/lib/logger.ts",
        "scripts/metrics-lib.mjs",
        "scripts/new-project-lib.mjs",
        "scripts/new-project-copy.mjs",
      ],
      exclude: ["src/server.ts"],
      thresholds: { lines: 80, branches: 80, functions: 80, statements: 80 },
    },
  },
});
