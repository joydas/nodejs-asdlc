---
name: spec-writer
description: Use when a rough idea or issue needs an approved, testable feature specification; skip for implementation-only requests or when scope is already approved.
---

# Write a feature specification

## Inputs

- Issue ID and URL, if available.
- Rough idea, user outcome, constraints, and known dependencies.

## Steps

1. Read the issue, relevant code/docs, and `AGENTS.md`.
2. Separate confirmed facts from assumptions; ask about material ambiguity.
3. State outcome, scope, non-goals, stakeholders, constraints, and dependencies.
4. Write observable Given/When/Then acceptance criteria.
5. Identify security/privacy, reliability, performance, and operational NFRs and risks.
6. Propose a test approach and rollout/rollback notes.
7. Save `docs/specs/<id>-<slug>.md`; use `docs/definition-of-ready.md` as the gate.

## Output

`docs/specs/<id>-<slug>.md` with assumptions and unresolved decisions clearly marked. Do not implement the feature.
