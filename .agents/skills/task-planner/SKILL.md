---
name: task-planner
description: Use when an approved spec must become a sequenced, estimable issue checklist; skip when the user only wants a spec or the task is already a single small change.
---

# Plan implementation tasks

## Inputs

- Human-approved spec under `docs/specs/`.
- Issue URL/ID and repository structure.

## Steps

1. Confirm spec approval and read applicable `AGENTS.md` files.
2. Break work into independently testable tasks with acceptance evidence.
3. Identify dependencies, parallel work, assumptions, owners, and risks.
4. Estimate each task (S/M/L or hours, label the scale) and the total.
5. Include tests, docs, security, and rollout work; do not hide them as follow-up.
6. Return a checklist suitable for the GitHub issue and flag any scope that needs human clarification.

## Output

An issue checklist with dependencies and estimates. Do not edit implementation files or change the approved spec.
