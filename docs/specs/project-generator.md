# Specification: Phase 7 project generator

## Status

Draft for issue #19. The selected mode is a local scaffold generated from a template checkout. The generator is run from that checkout and creates a new local project directory; it does not run after `gh repo create --template` in the resulting repository. Human approval is pending.

## Outcome

An operator can create a clean, locally initialized service project from the template checkout with a validated identity, predictable local checks, and a printed checklist for later GitHub-hosted setup.

## Scope

- Add `scripts/new-project.mjs`, a separate tested pure-logic library (following `scripts/metrics-lib.mjs`), and a PowerShell 5.1 wrapper at `scripts/new-project.ps1`.
- Accept project name, destination directory, GitHub owner, and `--dry-run`.
- Copy the template checkout using the exact exclusions below; copy the agent layer and process docs.
- Rewrite project metadata and all inventoried references below.
- Initialize Git on `main` and make one conventional initial commit in staging before moving the completed project into place.
- Print, but never execute, the numbered operator checklist for remote GitHub setup.
- Prove generation in a throwaway project, run `npm ci` and `npm run check`, record sanitized evidence in the template repository, then have the operator delete the throwaway project.

## Non-goals

- In-place post-init work in a repository created using `gh repo create --template`.
- Pure-copy mode, remote repository creation, GitHub API calls, or changing GitHub settings from the generator.
- Creating credentials, tokens, secrets, or environment values.
- Installing dependencies as part of generation.
- Deleting or cleaning up an operator-owned non-empty destination.
- Preserving file modes, including executable bits.

## Inputs and validation

- `--name <project-name>`: required. Must be unscoped, lowercase, and valid both as an npm package name and a Docker image tag. Reject invalid names before writes.
- `--destination <path>`: required. Resolve relative paths from the caller's current working directory. It may be absent or an existing empty directory; a non-empty destination is refused.
- Refuse a destination inside the template root or a destination that contains the template root. Resolve canonical paths, including existing ancestors, before checking containment; reject ambiguous paths and symlink/reparse-point escapes.
- `--owner <github-owner>`: required. Must follow GitHub owner rules: alphanumeric characters and single hyphens, at most 39 characters, with no leading or trailing hyphen.
- `--dry-run`: optional. Validate and report planned actions and checklist without writing, creating, or removing directories and without invoking Git.

## Copy, exclusions, and special files

Copy the template checkout tree, preserving the agent layer (`AGENTS.md`, `.agents/`, `.codex/`) and process documentation. Exclude these exact paths/patterns:

- `.git/`, `node_modules/`, `coverage/`, `dist/`, and `docs/status/`.
- `.env*` files except `.env.example`.
- Files matching `*.log`.
- The generator files `scripts/new-project*.mjs` and `scripts/new-project*.ps1`, plus their tests.
- `docs/specs/version-endpoint*.md` and `docs/specs/project-generator*.md`.

Only files tracked by Git in the template checkout are copied; the CLI obtains the list via `git ls-files -z` using `execFileSync` argument arrays (Task 4). In particular, preserve the agent layer and process docs. Copy `docs/raid.md` as a blank RAID template: retain its headings and table structure, remove project-specific entries/decisions/assumptions/issues/dependencies, and leave a short instruction that the generated project must record its own risks. This avoids transferring template-specific risks and identifiers while preserving the governance form.

Keep ADRs `docs/decisions/0001-0007` in the generated project. They document applicable enduring choices about npm, Fastify, coverage, tooling, release handling, and Node runtime; stripping them would remove relevant project rationale. Rewrite template identity tokens in them while retaining the supersession history in ADRs 0005 and 0007.

## Rewrite inventory

Rewrite every occurrence of the case-insensitive tokens `node-service-template`, `nodejs-asdlc`, and `joydas` in all copied files, with no allowlist and no provenance line. The tracked-file inventory from `git grep -n -i -e node-service-template -e nodejs-asdlc -e joydas` is covered file by file below; update the inventory if the grep output changes:

- `package.json`: set `name` to the validated project name, `version` to `0.1.0`, and `description` to a deterministic description derived from the project name. Keep other metadata and scripts intact.
- `package-lock.json`: set the top-level `name` and `packages[""] .name` to the validated project name; preserve the lockfile's other data.
- `README.md`: update title, descriptions, badges/links, and repository references to the generated name and `OWNER/NAME`.
- `Dockerfile`: update image/project references if present; retain runtime behavior.
- `.github/workflows/ci.yml`: update Docker tags and container names to the generated name; preserve CI behavior.
- `scripts/metrics.mjs`: update the default GitHub repository from `joydas/nodejs-asdlc` to `OWNER/NAME`.
- `src/lib/logger.ts`: update the structured logger's service identity to the generated project name.
- `tests/unit/logger.test.ts`: update the expected service identity to the generated project name.
- `LICENSE`: inspect and rewrite any matching token while preserving license text and legal meaning.
- `CODEOWNERS`: inspect and rewrite any matching token to the generated owner/repository identity where it represents ownership; preserve unrelated ownership rules.
- `SECURITY.md`: inspect and rewrite matching repository/owner references to `OWNER/NAME`.
- `.github/ISSUE_TEMPLATE/**` and `.github/PULL_REQUEST_TEMPLATE.md`: inspect and rewrite matching identity tokens while preserving the templates' content and workflow.
- `docs/decisions/0001-0007`: rewrite every matching token while preserving decision content and ADR 0005/0007 supersession history.
- Other copied docs: rewrite any matching token to the generated identity where it refers to this project. Preserve generic examples and third-party references only when they do not contain any of the three forbidden tokens.

After rewriting, a case-insensitive scan of the complete generated output must prove none of these tokens remains: `node-service-template`, `nodejs-asdlc`, or `joydas`. There is no allowlist and no provenance line. The rewrite inventory must be updated when `git grep -n -i -e node-service-template -e nodejs-asdlc -e joydas` produces different files.

## Generation, Git, and checklist behavior

- Validate all inputs and template source before output changes.
- Generate into a unique sibling staging directory. Rewrite and validate the staged result, then run `git init --initial-branch=main`, `git add --all`, and `git commit -m "chore: initialize <project-name>"` in the staging directory.
- Use `execFileSync` with executable and argument arrays only; do not use shell strings or shell mode. Git must not be run in the template checkout.
- Require usable Git `user.name` and `user.email`; if either is missing, fail clearly before staging/Git work and leave destination untouched. Git config values are only checked/used by Git and are never copied into generated files or evidence.
- Once staging is complete and committed, move it into place. For an existing empty destination, remove only that empty directory immediately before rename (or copy staged content in if platform behavior requires it). Never remove a non-empty destination.
- The PowerShell 5.1 wrapper must safely forward arguments including paths with spaces, preserve exit status, and contain no `--jq` usage.
- Print a numbered operator checklist only. Exact commands/settings:
  1. `gh repo create OWNER/NAME --public` (or choose private if intended).
  2. For a public repository, apply the ruleset: `gh api -X POST repos/OWNER/NAME/rulesets --input .github/rulesets/main-protection.json`.
  3. Set merge policy: `gh repo edit OWNER/NAME --enable-squash-merge --disable-merge-commit --disable-rebase-merge --delete-branch-on-merge --enable-auto-merge`.
  4. Enable applicable security features in repository settings (secret scanning/push protection where available, Dependabot alerts and security updates, and code scanning/CodeQL).
- Branch the ruleset guidance: public repository -> apply the ruleset; private repository on GitHub Free -> ruleset unavailable, rely on CI and hooks, and see R-01 in `docs/raid.md`. State explicitly that GitHub Free requires a public repository for rulesets.
- Never execute these network commands or settings changes from the generator.

## Idempotency and failure behavior

- A non-empty destination is refused before mutation and preserved byte-for-byte.
- A repeat run against a generated non-empty destination fails with the same clear error; it never overwrites or merges.
- An existing empty destination is retained until staging, rewrite validation, and Git commit succeed; only then may that empty directory be removed for placement.
- On copy, rewrite, Git init, add, commit, or final placement failure, remove only invocation-owned staging/output. Preserve pre-existing operator content. Report the failed step and safe corrective action.
- If Git identity is missing, report that `user.name` and/or `user.email` must be configured and exit without changing the destination.
- Account for Windows rename semantics when destination is an existing empty directory. Test the remove-empty-then-rename path; if rename fails after removal, attempt to restore an empty destination and report recovery status.
- Errors must not print environment variables, credential values, tokens, or secret contents.

## Open questions and recommended answers

These decisions are recommendations for operator approval; the mode and exclusions explicitly stated above reflect the current operator direction.

| Open question / assumption                                                                           | Recommended answer                                                                                                                                   | Reason                                                                                               |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| What description should replace the template package description?                                    | Derive a deterministic description from the validated project name; no extra input in this issue.                                                    | Keeps the requested interface small and output repeatable.                                           |
| Which docs should retain the name `node-service-template` when it appears as an explanatory example? | Replace all occurrences in copied output, then adjust generic examples to neutral wording; acceptance scan requires zero occurrences.                | Prevents misleading template identity in a generated project.                                        |
| How should `docs/raid.md` be initialized?                                                            | Keep its structure as a blank RAID form and remove current entries.                                                                                  | Preserves the governance process without leaking template-specific context or risk IDs.              |
| Should ADRs 0001-0007 be retained?                                                                   | Keep all seven, including the supersession history in 0005 and 0007.                                                                                 | They describe technical choices that remain relevant in generated services.                          |
| What exact security controls should checklist item 4 include?                                        | Link/describe GitHub settings for secret scanning and push protection where available, Dependabot alerts/security updates, and CodeQL/code scanning. | Makes the operator step actionable while allowing feature availability to vary by plan.              |
| What should happen when Windows cannot rename staging over an existing empty directory?              | Remove only the confirmed-empty destination, rename staging, and restore an empty directory if rename fails.                                         | Avoids data loss while supporting Windows directory semantics.                                       |
| Where should E2E evidence live?                                                                      | Store `docs/status/e2e-generator-<UTC date>.md` in the template repository, not the generated project.                                               | Keeps proof with the change while excluded status material does not propagate to generated projects. |

## Acceptance criteria

1. **Given** a valid unscoped lowercase npm-safe and Docker-tag-safe project name, destination, and GitHub owner, **when** generation completes, **then** output metadata and references use the new identity and a case-insensitive scan finds none of `node-service-template`, `nodejs-asdlc`, or `joydas` anywhere in output.
2. **Given** an owner with only alphanumeric characters and single internal hyphens, length 1-39, **when** it is supplied, **then** it is accepted; leading/trailing hyphens, consecutive hyphens, invalid characters, or overlength values are rejected before writes.
3. **Given** invalid/missing inputs or missing Git `user.name`/`user.email`, **when** the CLI runs, **then** it exits non-zero with a clear error and leaves destination unchanged.
4. **Given** a non-empty destination, **when** the CLI runs, **then** it refuses before mutation and preserves every existing file.
5. **Given** valid inputs with `--dry-run`, **when** the CLI runs, **then** it reports planned operations and checklist without filesystem changes or Git invocation.
6. **Given** a successful generation, **when** Git is inspected, **then** a repository on branch `main` has one conventional initial commit created in staging through shell-free `execFileSync` argument arrays before placement.
7. **Given** the copy operation, **when** generated output is inspected, **then** it excludes exactly the paths/patterns listed above, retains `.env.example`, agent/process docs, and ADRs 0001-0007, and contains a blank RAID template.
8. **Given** the printed checklist, **when** the operator reads it, **then** it includes the exact commands and settings above, public/private Free branching, the R-01 note, and no executed network step.
9. **Given** Windows PowerShell 5.1, **when** the wrapper receives arguments containing spaces, **then** values and exit status are forwarded correctly and the wrapper has no `--jq` usage.
10. **Given** pure logic and CLI tests, **when** they run, **then** they use temp directories and cover copy/exclusions, rewrite inventory/no-template-identity scan, validation, dry-run, empty and non-empty destination behavior including Windows placement, missing Git identity, Git failure cleanup, and repeat-run behavior.
11. **Given** a destination inside or containing the template root, **when** generation is requested, **then** it is rejected before writes and neither tree is changed.
12. **Given** a throwaway generated project, **when** the operator runs `npm ci` and `npm run check`, **then** both succeed. Record exactly in `docs/status/e2e-generator-<UTC date>.md` in the template repository: UTC timestamp; template source revision from `git rev-parse HEAD`; Node/npm versions; sanitized arguments (name, owner, destination basename, dry-run=false); generated package name; generated initial commit SHA and subject; each command and exit code; overall result. Do not record output, environment values, credentials, or tokens. After evidence is saved, the operator deletes the throwaway project.

## Quality and security requirements

- Keep pure validation/planning/copy/rewrite logic separate from CLI effects and test it using temp directories.
- Use Node built-ins only unless a separately approved ADR supports a dependency.
- All writes stay within the template repository evidence path or the validated destination/staging paths.
- Process execution uses `execFileSync` with explicit argument arrays and no shell.
- The generator makes no network calls and runs no GitHub commands/settings changes.
- Output is reproducible for equivalent inputs except Git metadata and timestamped evidence.
- Never persist secrets, tokens, credentials, environment-derived values, Git identity values, or command output.

## Risks

- **R-01 / GitHub Free rulesets:** A private repository on GitHub Free cannot use the required ruleset; use CI and hooks as manual gates. This is already recorded in `docs/raid.md`; checklist must branch accordingly.
- **Partial filesystem output:** Mitigate with staging, ownership-scoped cleanup, and failure-path tests.
- **Windows rename behavior:** Rename over an existing empty directory may fail. Test remove-empty-then-rename and recovery behavior.
- **Reference drift:** Maintain the rewrite inventory and assert no template identity remains in output.
- **Sensitive material copying:** Exclude `.env*` except `.env.example` and other listed artifacts; scan output for template identity and secret-pattern fixtures.
- **Git identity availability:** Preflight identity and test clear no-mutation failure.
- **Windows argument handling:** Verify PowerShell 5.1 quoting with spaced paths.

No new RAID entry is proposed. The GitHub plan limitation is R-01; other risks are controlled by the acceptance criteria and task plan.

## Test and end-to-end approach

- Test library logic with temporary source/destination trees and fixture files for each exclusion and rewrite.
- Test process arguments and ordering, including initial branch, staging working directory, initial commit, and the missing Git identity path.
- Test existing empty destination placement on Windows, including rename failure recovery.
- Verify PowerShell 5.1 wrapper forwarding with spaced arguments and absence of `--jq`.
- Run focused tests, `npm run check`, and `npm run build`.
- Operator E2E follows AC11 and stores sanitized evidence at the specified template path before deleting the throwaway project.

## Rollout and rollback

- Ship through the normal reviewed PR and CI process; remote setup remains operator-controlled.
- If generation fails, correct the reported input/environment issue and rerun; non-empty destinations are never overwritten.
- Roll back by reverting generator files, tests, and docs. Generated projects are independent copies.

## Dependencies and readiness

- Prerequisite: Task 0 exports ruleset `29985779` to `.github/rulesets/main-protection.json`, excluding IDs and actor data. Human review must confirm the sanitized file before implementation proceeds.
- No external dependency is expected.
- Ready for implementation after human approval and `agent-ready` labeling per `docs/definition-of-ready.md`.
