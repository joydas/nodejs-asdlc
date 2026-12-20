# ADR 0005: Use release-please

- Status: Superseded by ADR 0007
- Status: Accepted
- Date: 2026-12-18
- Decision owners: Platform

## Context and problem statement

Automate versioning, changelog updates, and GitHub release notes for a single-package service using Conventional Commits.

## Considered options

1. release-please.
2. Changesets.

## Decision outcome

Use release-please. Its release PR workflow fits a single-package repository and Conventional Commits. Changesets is a stronger fit for coordinated package-by-package versioning in a multi-package monorepo.

## Consequences

- A human reviews and merges the release PR before the GitHub release is created.
- GitHub Actions setup and release permissions are deferred to Phase 5.
- npm publication stays disabled until the operator explicitly approves it.
