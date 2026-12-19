---
name: bug-triage-fix
description: Use when a defect needs reproduction, root-cause analysis, and a regression-tested fix; skip for feature requests or non-reproducible reports that need information first.
---

# Triage and fix a bug

## Inputs

- Bug issue with repro steps, expected/actual behavior, and severity.
- Relevant logs or failing CI output with secrets/PII removed.

## Steps

1. Reproduce the defect and record environment and exact evidence.
2. If reproduction needs missing information, ask for it and stop before guessing.
3. Add a failing regression test before changing production code.
4. Trace the cause, make the smallest safe fix, and rerun targeted plus full checks.
5. Update operational/user docs and `CHANGELOG.md` if the project maintains one.
6. Prepare a fix PR with impact, root cause, test evidence, and rollback.

## Output

Fix PR draft with reproduction evidence and regression test. Never weaken or disable a test to make the fix pass.
