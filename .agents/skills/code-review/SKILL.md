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
4. For each finding, identify the acceptance criterion or existing test assertion that would be violated or broken. Explain the reasoning from the criterion or assertion, even when tests cannot be run.
5. Report only actionable findings, ordered blocker/major/minor/nit. Every finding must include a precise `path:line`, impact, and suggested fix.
6. If there are no findings, state that and summarize residual test/coverage gaps.

## Output

Markdown review comments with severity tags. Do not approve or merge on behalf of a human.
Explicitly list which checks were run and which checks were reasoned from code, criteria, or test assertions without execution.
