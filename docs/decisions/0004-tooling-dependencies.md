# ADR 0004: Keep the service tooling small and standard

- Status: Accepted
- Date: 2026-12-18
- Decision owners: Platform

## Context

The template needs a small, repeatable toolchain for a TypeScript HTTP service and its quality gates.

## Dependency rationale

| Dependency                                           | Reason                                                                         |
| ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| `fastify`                                            | HTTP routing, lifecycle, structured request logging, and in-process injection. |
| `pino`                                               | Structured JSON application logs with redaction support.                       |
| `zod`                                                | Runtime parsing and fail-fast validation of environment configuration.         |
| `typescript`                                         | Strict static type checking and build compilation.                             |
| `tsx`                                                | Cross-platform TypeScript development runner with watch mode.                  |
| `eslint`, `@eslint/js`, `typescript-eslint`          | Flat-config JavaScript/TypeScript linting with strict and type-aware rules.    |
| `eslint-config-prettier`, `prettier`                 | Consistent formatting and removal of conflicting stylistic lint rules.         |
| `vitest`, `@vitest/coverage-v8`                      | Fast test runner and built-in V8 coverage with threshold enforcement.          |
| `@types/node`                                        | TypeScript declarations for supported Node.js APIs.                            |
| `husky`                                              | Cross-platform Git hook installation using Git's hook shell.                   |
| `lint-staged`                                        | Restricts pre-commit formatting/linting to staged files.                       |
| `@commitlint/cli`, `@commitlint/config-conventional` | Enforces Conventional Commit messages.                                         |
| `release-please`                                     | Automates release PRs and changelog/version updates from Conventional Commits. |

## Consequences

Every dependency has one narrow role. Reassess a package if its capability is unused; dependency upgrades follow `docs/decisions/0000-template.md` and the dependency-update workflow.
