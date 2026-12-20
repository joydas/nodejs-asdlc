# Node Service Template - Agent Instructions

## Purpose and stack

Reusable Windows-friendly Node.js HTTP service template. Default runtime is Node major `24` (`.nvmrc`); `engines` permits Node 24 and Node 26. The planned CI compatibility matrix is 24/26. Tool and dependency versions: see `package.json`.

## Commands

- Install: `npm ci`
- Run locally: `npm run dev`; production: `npm run build`, then `npm start`
- Definition of done: `npm run check`
- Build verification: `npm run build`
- Tests: `npm test`; coverage: `npm run test:coverage`
- Delivery metrics: `npm run metrics` (GitHub CLI; use `--fixtures <dir>` for offline fixtures)
- Formatting: `npm run format`; verify with `npm run format:check`
- Lint: `npm run lint`; autofix: `npm run lint:fix`

## Directory map

- `src/app.ts`: Fastify app and route registration
- `src/server.ts`: startup, listen, and graceful shutdown
- `src/config/`: Zod environment parsing
- `src/lib/`: shared infrastructure such as Pino logger
- `tests/unit/`, `tests/integration/`: unit and in-process HTTP tests
- `docs/`: operations, decisions, specs, and governance
- `.agents/skills/`: repo workflows; `.codex/agents/`: custom Codex roles

## Working conventions

- Use ESM and strict TypeScript. Keep route behavior and validation close to the feature; validate environment at startup.
- Write a failing test before new behavior. Every bug fix needs a regression test. Prefer behavioral assertions; do not use snapshots as a substitute for meaningful tests.
- Keep Pino logs structured; never log credentials, tokens, or PII. Preserve request correlation and redact sensitive fields.
- Use Conventional Commits and branches `feat/<issue-id>-<slug>`, `fix/<issue-id>-<slug>`, or `chore/<issue-id>-<slug>`.
- Keep PRs focused and aim for fewer than 400 changed lines. Explain risks, rollback, and test evidence in the PR template.
- Use PowerShell-compatible commands on Windows; keep source text LF via `.gitattributes`.
- If PowerShell blocks npm `.ps1` shims by execution policy, invoke `npm.cmd`.
- Keep changes minimal; do not include unrelated refactors. Add every new environment variable to the Zod config schema and `.env.example` together.

## Definition of Done

`npm run check` and `npm run build` pass; acceptance criteria have tests; docs are updated; material design choices have an ADR; and the PR template includes test evidence, risk/rollback, and agent-assistance disclosure. Human approvals and required CI must be complete before merge.

## Boundaries

- Never edit `package-lock.json` by hand; use npm and review the generated diff.
- Do not add a dependency without an ADR rationale.
- Never use `--no-verify`; never rewrite pushed history.
- Do not claim a command passed unless you ran it in this session and saw its output. Paste command output as evidence in the PR.
- Do not edit `.github/workflows/**` or `.env*` without explicit task instruction. Never commit real environment files.
- Never force-push, merge to `main`, disable a test to make CI pass, or expose secrets/PII in logs.
- Do not publish packages, create remote repositories, change GitHub settings, or deploy without explicit authorization.
- The implementer role may change production code; tester may change tests only when assigned. Planner, reviewer, and security reviewer are instruction-level read-only roles.

## Escalate before proceeding

Stop and ask when requirements are ambiguous, a change is security-sensitive, an API/schema change is breaking, a new dependency is proposed, or more than three fix attempts have failed. Human approval is required for spec approval, merge, release, and changes to auth, payments, or data schema.
