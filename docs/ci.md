# Continuous integration

| Workflow                                      | Trigger                                                    | Checks                                                                                                   |
| --------------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `CI` (`ci.yml`)                               | Pull requests to `main`; pushes to `main`                  | `check` (Node 24 and 26 on Ubuntu; Node 24 on Windows), `audit`, `docker-build`, and aggregate `ci-gate` |
| `CodeQL` (`codeql.yml`)                       | Pull requests to `main`; pushes to `main`; weekly schedule | `codeql` static analysis for JavaScript and TypeScript                                                   |
| `Dependency Review` (`dependency-review.yml`) | Pull requests                                              | `dependency-review`, failing on high or critical severity                                                |
| `PR Hygiene` (`pr-hygiene.yml`)               | Pull request opened, reopened, synchronized, or edited     | `pr-title`, validating Conventional Commit types                                                         |

## Required checks on `main`

Configure `ci-gate` and `pr-title` as required status checks in the main-protection ruleset.

## Audit policy

`npm audit --audit-level=high` runs as a separate CI job. A newly reported advisory should be triaged and addressed; do not bypass the failing check.

## Release automation

The release workflow is deferred. GitHub documents that events caused by `GITHUB_TOKEN` generally do not trigger new workflow runs, with exceptions including `workflow_dispatch`, `repository_dispatch`, and approval-required pull request events for opened, synchronized, or reopened PRs. A release workflow that creates PRs with `GITHUB_TOKEN` therefore cannot rely on those PR events to automatically start the usual checks. [GitHub documentation: triggering a workflow](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow).
