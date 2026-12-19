---
name: dependency-update
description: Use when proposing or applying a dependency upgrade; skip for new product dependencies, which require a separate ADR and human decision.
---

# Update dependencies safely

## Inputs

- Target package(s), current manifest/lockfile, and reason for the update.
- Official changelog/advisory and applicable Node/npm support requirements.

## Steps

1. Read release notes and security advisories from authoritative sources.
2. Check compatibility and whether the package is direct/transitive; identify major-risk changes.
3. Update manifests only with npm commands; never edit `package-lock.json` by hand.
4. Review the lockfile diff, run `npm ci`, `npm run check`, `npm run build`, and `npm audit --audit-level=high`.
5. Summarize behavior changes, risk, rollback, and remaining advisories in the PR.

## Output

Upgrade PR draft with package/version table, sources, risk, and check results. Do not suppress audit findings to get a green build.
