# Test strategy

## Pyramid

- Unit tests cover small pure functions and configuration parsing.
- In-process integration tests build the Fastify app and exercise HTTP behavior with `app.inject()`.
- Add system/container tests only for production-critical infrastructure boundaries.

## Rules

- Write a failing test before new behavior; add a regression test for each bug.
- Cover acceptance criteria and meaningful error paths. Avoid snapshots as a substitute for behavioral assertions.
- `npm run check` is the local definition of done.
- Coverage uses Vitest's V8 provider with an initial 80% threshold for lines, branches, functions, and statements. The threshold is a ratchet: raise it as legacy gaps are closed; do not lower it to pass a build.
- For flaky tests, capture a reproducible failure before changing retry or timeout behavior.
