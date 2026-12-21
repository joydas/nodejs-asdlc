# Continuous integration

| Workflow                                      | Trigger                                                    | Checks                                                                                                   |
| --------------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `CI` (`ci.yml`)                               | Pull requests to `main`; pushes to `main`                  | `check` (Node 24 and 26 on Ubuntu; Node 24 on Windows), `audit`, `docker-build`, and aggregate `ci-gate` |
| `CodeQL` (`codeql.yml`)                       | Pull requests to `main`; pushes to `main`; weekly schedule | `codeql` static analysis for JavaScript and TypeScript                                                   |
| `Dependency Review` (`dependency-review.yml`) | Pull requests                                              | `dependency-review`, failing on high or critical severity                                                |
| `PR Hygiene` (`pr-hygiene.yml`)               | Pull request opened, reopened, synchronized, or edited     | `pr-title`, validating Conventional Commit types                                                         |

## Required checks on `main`

Configure `ci-gate` and `pr-title` as required status checks in the main-protection ruleset.

## Portable main-branch ruleset

`.github/rulesets/main-protection.json` is the portable, repository-independent ruleset configuration for protecting `main`. Apply it to a public repository with:

```powershell
gh api -X POST repos/OWNER/NAME/rulesets --input .github/rulesets/main-protection.json
```

Public repositories can use the ruleset on GitHub Free. Private repositories on GitHub Free cannot use rulesets; rely on CI and hooks as manual gates and see R-01 in [the RAID log](raid.md). The file is squash-only by design. It is intentionally stricter than the live template repository ruleset, which also allows merge and rebase and relies on repository settings for merge policy.

## Audit policy

`npm audit --audit-level=high` runs as a separate CI job. A newly reported advisory should be triaged and addressed; do not bypass the failing check.

## Release automation

Releases are manual with `gh`; see [ADR 0007](decisions/0007-manual-releases.md) and the [manual release flow](release.md).
