---
name: security-review
description: Use for an OWASP-oriented security review of a diff or service boundary; skip for general quality reviews with no security scope.
---

# Review security risks

## Inputs

- Diff/PR and relevant API, auth, data-flow, and deployment context.
- Applicable policy in `SECURITY.md` and `AGENTS.md`.

## Steps

1. Read code and trace trust boundaries; treat external inputs as untrusted.
2. Check validation, authentication/authorization, secrets, SSRF, injection, dependency/supply-chain risk, and PII in logs.
3. Check errors, rate/resource limits, unsafe defaults, and security test coverage.
4. Cite evidence and describe exploitability and impact; do not claim a clean bill from a limited diff.
5. Recommend specific fixes and verification.

## Output

Findings table: severity, location, scenario/impact, evidence, and remediation. Do not edit files or expose credentials in the report.
