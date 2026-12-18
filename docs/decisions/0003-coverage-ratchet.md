# ADR 0003: Enforce coverage thresholds as a ratchet

- Status: Accepted
- Date: 2026-12-18
- Decision owners: Platform

## Context and problem statement

Prevent new changes from lowering the template's test coverage.

## Decision outcome

Use Vitest with V8 coverage and initial 80% lines, branches, functions, and statements thresholds. Raise thresholds as existing code gains coverage; do not lower them to make CI pass.

## Consequences

- Tests must cover both behavior and meaningful branches.
- Refactor threshold changes require an ADR update and review.
