# Delivery process

```mermaid
flowchart LR
  A[Idea] --> B[Issue: form and labels]
  B --> C[spec-writer]
  C --> D{HUMAN spec approval}
  D --> E[task-planner]
  E --> F[agent-ready label]
  F --> G[implement-feature on short-lived branch]
  G --> H[Pull request]
  H --> I[CI + code-review + security-review]
  I --> J{HUMAN merge approval}
  J --> K[Squash merge]
  K --> L[Manual release: docs/release.md]
  L --> M[status-report]
```

| Step           | Owner human/agent                                | Input                                | Output                                                  | Gate                                   | Evidence                           |
| -------------- | ------------------------------------------------ | ------------------------------------ | ------------------------------------------------------- | -------------------------------------- | ---------------------------------- |
| Idea to issue  | Human                                            | User or business need                | Issue with form, scope, labels, and acceptance criteria | Human confirms issue intent            | Issue body and labels              |
| Spec           | Agent (`spec-writer`)                            | Issue                                | Approved-ready spec                                     | **HUMAN spec approval**                | Spec approval recorded in issue/PR |
| Task plan      | Agent (`task-planner`)                           | Approved spec                        | Ordered implementation tasks                            | Scope and dependencies checked         | Task checklist                     |
| Ready label    | Human                                            | Task plan                            | `agent-ready` issue                                     | Human applies label                    | Issue label history                |
| Implementation | Agent (`implement-feature`)                      | Ready issue and task plan            | Tested changes on short-lived branch                    | Branch and acceptance criteria checked | Tests and branch diff              |
| Pull request   | Agent with human owner                           | Branch                               | PR with evidence, risk, rollback                        | PR review requested                    | PR description and CI links        |
| Review and CI  | CI and agents (`code-review`, `security-review`) | PR diff                              | Passing checks and findings                             | Findings resolved; CI green            | CI results and review comments     |
| Merge          | Human                                            | Approved PR                          | Squash merge to `main`                                  | **HUMAN merge approval**               | PR approval and merge record       |
| Release        | Human                                            | Merged version bump                  | GitHub release per `docs/release.md`                    | **HUMAN release approval**             | Tag, release URL, and verification |
| Status report  | Agent (`status-report`)                          | Metrics output and delivery evidence | RAG report                                              | Human verifies decisions and updates   | Dated report and source evidence   |

Human approval is required for spec approval, merge, release, and anything touching auth, payments, or data schema.

The PR template's agent-assistance section and the `agent-generated` label are the canonical markers for agent metrics.

## Branching

Use trunk-based development with short-lived branches named `type/<issue-id>-slug` (for example, `feat/42-export-csv`). Keep branch lifetime to about two days. Use feature flags for incomplete work that must merge before it is user-ready. Squash merge, using the PR title as the commit message.

**Known gap:** private repositories on a GitHub Free plan cannot enforce the branch ruleset. Required checks and approval gates then need operator enforcement.
