---
name: implement-feature
description: Use when a human-approved spec or issue is ready for code; skip for unapproved ideas, triage-only work, or read-only review.
---

# Implement a feature with TDD

## Inputs

- Approved issue/spec and task checklist.
- Applicable `AGENTS.md` instructions and current branch/worktree state.

## Steps

1. Confirm the issue meets `docs/definition-of-ready.md`; resolve ambiguity before coding.
2. Create a short-lived `feat/<issue-id>-<slug>` branch; never work directly on `main`.
3. Add the smallest failing test for one acceptance criterion and run it. Confirm it fails for the intended reason (missing behavior), not because of a typo, broken import, or test setup error.
4. Implement the minimal change, rerun the test, then refactor.
5. Repeat for each criterion; add docs and an ADR when required.
6. Run `npm run check` and `npm run build`; inspect `git diff` and the working tree. Paste the observed check and build output as evidence in the PR draft.
7. Prepare Conventional Commit messages and a PR draft using `.github/PULL_REQUEST_TEMPLATE.md`.

## Output

Feature branch, tested commits, and PR draft with test evidence/risk/rollback. Do not push, merge, or release without explicit authorization.
