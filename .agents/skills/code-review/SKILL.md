---
name: code-review
description: Use to review a proposed diff against project instructions, spec, and security expectations; skip when asked to implement or rewrite the change.
---

# Review a change

## Inputs

- Base/head diff or PR URL.
- Approved spec/issue and applicable `AGENTS.md` files.

## Steps

1. Read the diff and relevant callers/tests; do not edit files.
2. Check correctness, regressions, API compatibility, security, tests, docs, and maintainability.
3. Verify important behavior with available evidence; label unverified assumptions.
4. Report only actionable findings, ordered blocker/major/minor/nit, with file/line, impact, and suggested fix.
5. If there are no findings, state that and summarize residual test/coverage gaps.

## Output

Markdown review comments with severity tags. Do not approve or merge on behalf of a human.
