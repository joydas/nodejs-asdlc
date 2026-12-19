# Agent setup

## Instruction hierarchy

Codex reads global instructions first, then repository-root instructions, then nested instructions from the repository path. Later, more-specific instructions add context for their directory. Keep global policy portable and repo policy stack-specific. See the [Codex AGENTS.md guidance](https://developers.openai.com/codex/guides/agents-md).

### Global AGENTS.md draft — review before installation

Proposed target: `%USERPROFILE%\.codex\AGENTS.md` (`C:\Users\<user>\.codex\AGENTS.md` on this Windows setup). This is a draft only; do not install until the operator reviews it.

```markdown
# Global Codex Instructions

- Give concise progress and completion reports. Use Markdown tables for metrics and acceptance results.
- On Windows, prefer native PowerShell commands and Windows-safe paths; do not assume Bash or WSL.
- Verify current tool behavior and version-sensitive facts from official sources; cite sources when the result depends on them.
- Inspect the target and show the proposed change before destructive actions. Ask before destructive or outward-facing actions.
- Never commit, print, or transmit secrets, tokens, API keys, or personal data. Use placeholders in examples.
- Do not claim a command, test, install, or external action succeeded without observed evidence.
```

## Repository guidance

`AGENTS.md` at the repo root covers the project; `src/AGENTS.md` and `tests/AGENTS.md` narrow rules to their directories. The repo file stays under 150 lines. Review the files in this PR/working tree before adopting them.

When opening this repository in Codex, the operator must accept the project trust prompt for project-scoped `.codex` configuration to load.

## Codex permission profile

Current official docs list named permission profiles as beta and support extending `:workspace`. For this CLI (0.179.0), the config path is `%USERPROFILE%\.codex\config.toml`. Domain allowlist profiles were tested and were not enforced under the native Windows elevated sandbox: npm failed with `ENOTFOUND` and the proxy never started. The adopted setup is `approval_policy = "on-request"` with network off; approve network commands (`npm install`, `gh`, `git push`) per command or run them in the operator's shell. Do not combine `default_permissions` with legacy `sandbox_mode` or `sandbox_workspace_write` settings.

```toml
approval_policy = "on-request"
default_permissions = "node-dev"

[features]
network_proxy = true

[permissions.node-dev]
description = "Workspace writes with npm and GitHub network allowlist."
extends = ":workspace"

[permissions.node-dev.network]
enabled = true

[permissions.node-dev.network.domains]
"registry.npmjs.org" = "allow"
"github.com" = "allow"
"api.github.com" = "allow"
```

The network proxy is required for the domain rules to constrain command networking. The allowlist supports npm installs and GitHub CLI/API calls; keeping the domain set narrow reduces reach. `on-request` may interrupt work that needs broader access, while `never` would remove useful human review. Keep approvals on request and prefer adding a specific host only when the task requires it. Hosted web, MCP, and app traffic use separate controls.

### Working modes

- **Plan-only / review:** select the built-in `:read-only` permission profile in `/permissions`; use the planner, reviewer, or security-reviewer role.
- **Implement:** select the approved `node-dev` profile; use the implementer role on an approved short-lived branch.
- Custom roles inherit the parent session's permission profile. The custom-agent TOML schema does not define a per-agent `sandbox_mode`; the docs explicitly say `sandbox_mode` and `approval_policy` in a custom agent file do not override parent configuration (lines 358-360). They also state that custom instructions to avoid edits do not create a separate read-only sandbox (lines 291-294). Therefore read-only is advisory only for planner, reviewer, and security reviewer; enforce restrictions through the parent session permission profile. See [Codex subagents docs](https://developers.openai.com/codex/subagents).

## Custom agents and role separation

This Codex release supports project-scoped custom agents in `.codex/agents/*.toml`. Roles are intentionally narrow:

| Role              | May write                                        | Read-only scope                               | Handoff artifact                                              |
| ----------------- | ------------------------------------------------ | --------------------------------------------- | ------------------------------------------------------------- |
| Planner           | No                                               | Issue/spec decomposition                      | Issue checklist with estimates, dependencies, and assumptions |
| Implementer       | Application code, tests, docs on assigned branch | N/A                                           | Tested branch and PR draft                                    |
| Tester            | Test files only when explicitly assigned         | Production code and requirements              | Test evidence and gap list                                    |
| Reviewer          | No                                               | Full diff/spec/relevant code                  | Severity-tagged findings                                      |
| Security reviewer | No                                               | Diff, data flows, config, dependency metadata | Security findings table                                       |

The role prompts are in `.codex/agents/`. Codex subagents inherit the parent permission/sandbox policy; role text alone cannot enforce filesystem read-only. Do not delegate write work to review roles. Human owners approve specs, merges, releases, and auth/payment/schema changes.

## Skills

Repo skills are under `.agents/skills/<name>/SKILL.md` and follow the current `name`/`description` frontmatter format. Their descriptions state when to use and skip them; detailed steps list inputs and outputs. Codex 0.179.0 uses skill names/paths by default without full descriptions, so invoke skills explicitly with `$skill-name` when routing is ambiguous.

| Skill               | Output                             | Trigger prompt 1                                                                                  | Trigger prompt 2                                                                                   |
| ------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `spec-writer`       | `docs/specs/<id>-<slug>.md`        | `$spec-writer Turn issue 42 into a spec with G/W/T acceptance criteria and NFRs.`                 | `$spec-writer We have a rough idea for export; write scope, non-goals, risks, and tests.`          |
| `task-planner`      | Issue checklist                    | `$task-planner Break the approved issue 42 spec into small tasks with estimates.`                 | `$task-planner Identify dependencies and assumptions for this ready spec.`                         |
| `implement-feature` | Branch, tested commits, PR draft   | `$implement-feature Implement approved issue 42 with TDD and run check.`                          | `$implement-feature Deliver the accepted spec on a short-lived branch and prepare the PR.`         |
| `bug-triage-fix`    | Reproducible fix PR                | `$bug-triage-fix Reproduce issue 51, add a failing regression, fix root cause, and report.`       | `$bug-triage-fix Triage this production defect from the repro steps and prepare a tested fix.`     |
| `code-review`       | Severity-tagged Markdown findings  | `$code-review Review this branch against its spec and AGENTS.md without editing.`                 | `$code-review Inspect the diff for correctness, regression, compatibility, and test gaps.`         |
| `security-review`   | Security findings table            | `$security-review Review this diff for auth, injection, SSRF, secret, dependency, and PII risks.` | `$security-review Trace untrusted input and logging across the changed API path; report evidence.` |
| `test-gap-analysis` | Acceptance-to-test gap table       | `$test-gap-analysis Map each acceptance criterion in issue 42 to tests and coverage.`             | `$test-gap-analysis Find missing negative and boundary tests for this diff; do not implement.`     |
| `adr-writer`        | `docs/decisions/NNNN-*.md`         | `$adr-writer Record the decision to retain Fastify with options and consequences.`                | `$adr-writer Draft an ADR for the proposed runtime support matrix; leave Proposed for review.`     |
| `dependency-update` | Upgrade PR risk note               | `$dependency-update Review the Fastify release notes and plan a safe upgrade.`                    | `$dependency-update Update the vulnerable dependency using npm, inspect the lockfile, run checks.` |
| `release-manager`   | Release PR/notes and rollback note | `$release-manager Prepare the next release-please PR and summarize breaking changes.`             | `$release-manager Check release readiness and draft notes; do not publish or deploy.`              |
| `status-report`     | `docs/status/YYYY-WW.md`           | `$status-report Prepare this week's RAG report from GitHub issues, PRs, and releases.`            | `$status-report Summarize delivery risks, throughput, blockers, and decisions for week 2026-W50.`  |

## Custom agent definitions

Project-scoped custom agents are stored in `.codex/agents/*.toml`. Each file defines `name`, `description`, and `developer_instructions`, per the official [Codex subagents documentation](https://developers.openai.com/codex/subagents). Role instructions are not an OS security boundary: custom agents inherit the parent session permissions, so read-only roles must also run under an appropriately restricted parent permission profile.

## Skill smoke evaluation

Codex discovers repo skills from `.agents/skills/`; official guidance recommends explicit name/description metadata and testing prompts that should select and skip a skill. Evidence is recorded only for runs actually performed.

- `spec-writer`: pending execution; sample-service prompt targets a request-correlation response header; expected output is `docs/specs/0001-request-correlation-header.md` (draft, human approval required).
- `implement-feature`: pending execution. Planned smoke task uses the approved correlation-header spec, failing test first, implementation, `npm run check`, and PR draft. Git acceptance checks are currently being run by the operator; do not change the branch or claim a commit/PR until those operations finish and evidence is supplied.
- `code-review`: pending execution; read-only review of the resulting sample-service diff; report findings in severity order. If the implementation run is not completed, mark this evaluation pending rather than inventing a result.

## MCP evaluation

- **GitHub:** use `gh` CLI by default. It is already installed and authenticated per operator-attested Phase 1, supports scripts, and avoids adding a server credential/config. GitHub MCP could offer structured issue/PR operations and context, but is not needed for the current workflows; reconsider only if `gh` becomes a friction point.
- **Documentation/context:** use official docs and package release pages via web research for version-sensitive questions. An OpenAI Developer Docs MCP can be useful for repeated OpenAI API work, but this Node service does not need it by default. Do not configure an MCP server requiring credentials without explicit approval.

## Status report template

```markdown
# Delivery status — YYYY-WW

| Dimension | RAG             | Evidence / variance | Owner / action |
| --------- | --------------- | ------------------- | -------------- |
| Scope     | Green/Amber/Red |                     |                |
| Schedule  | Green/Amber/Red |                     |                |
| Quality   | Green/Amber/Red |                     |                |
| Risk      | Green/Amber/Red |                     |                |

## Delivery metrics

State date window, definitions, sample sizes, and data gaps before interpreting results.

## Decisions needed

| Decision | Needed by | Owner | Impact if delayed |
| -------- | --------- | ----- | ----------------- |
```

## Adding or changing a skill

Keep a skill focused on one workflow. Use imperative steps and explicit inputs/outputs; prefer instructions over scripts unless deterministic code is needed. Add two positive trigger prompts and an adjacent negative control to the skill evaluation notes. Review the output against the declared contract before relying on it in delivery.
