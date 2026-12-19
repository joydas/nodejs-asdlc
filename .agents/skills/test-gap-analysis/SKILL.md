---
name: test-gap-analysis
description: Use when checking whether tests cover approved acceptance criteria or a reported change; skip when the request is to implement missing behavior.
---

# Find test gaps

## Inputs

- Spec/issue acceptance criteria and relevant diff.
- Test files and latest `npm run check`/coverage output, if available.

## Steps

1. Map each acceptance criterion to one or more tests.
2. Inspect positive, negative, boundary, and failure cases plus integration boundaries.
3. Compare to coverage output; identify uncovered behavior without treating coverage as proof of quality.
4. Rank gaps by user/security impact and suggest the smallest test that closes each gap.

## Output

Gap table: criterion/behavior, existing test, missing case, risk, and proposed test. Do not change source or tests.
