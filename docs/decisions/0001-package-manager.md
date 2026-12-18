# ADR 0001: Use npm

- Status: Accepted
- Date: 2026-12-18
- Decision owners: Platform

## Context and problem statement

Choose one package manager that is predictable on Windows and CI and does not require a global bootstrap step.

## Decision drivers

- Windows-first support and straightforward onboarding.
- Reproducible installs through a committed lockfile and `npm ci`.
- Minimize tooling and setup overhead.

## Considered options

1. npm bundled with Node.js.
2. pnpm managed through Corepack.

## Decision outcome

Use npm and pin its expected version in `packageManager`. npm is already available with Node.js and matches the required CI install workflow.

## Consequences

### Positive

- No additional package-manager activation or install step.
- `npm ci` is standard for clean CI installs.

### Negative

- npm uses more disk for some dependency layouts than pnpm.
- Projects needing monorepo-specific package isolation should reassess this choice.
