---
name: status-report
description: Use when preparing a weekly delivery report from repo evidence and operator-pasted metrics, issues, and PRs; skip when those sources are unavailable or the request is a one-off code status question.
---

# Prepare a weekly delivery report

## Inputs

- Inputs the agent reads from the repo: `docs/raid.md`, `docs/specs/*.md` (including `*.tasks.md`), the ADR list in `docs/decisions/`, and `docs/process.md`.
- Inputs the operator pastes: complete output of `npm run metrics -- --since <date>`, `gh issue list --state all --limit 30`, and `gh pr list --state all --limit 30`.
- Week `YYYY-WW` and repository.

## Steps

1. Read the repo inputs and use the operator-pasted outputs; do not depend on `docs/PROGRESS.md`.
2. Propose a RAG for scope, schedule, quality, and risk using `docs/status-report-template.md` criteria. Label each value `Proposed` and cite evidence in every RAG cell (issue/PR numbers, RAID IDs, spec file, and/or metric with its n).
3. Use `Missing` only when relevant evidence is truly absent from both repo files and pasted output, and state exactly what is needed.
4. Derive decisions needed from open RAID items and pending ADR follow-ups, naming the owner and impact if delayed.
5. Summarize throughput, blockers, and changes since prior week by reading earlier files in `docs/status/` if they exist; if none exist, state `no prior report`. Never state figures absent from repo files and pasted output. Carry `insufficient data` and `no incidents` wording through unchanged.
6. Paste the observed metrics output and output the report in chat; save it to `docs/status/YYYY-WW.md` only when the operator asks and the session can write files, using `docs/status-report-template.md`.

## Output

Evidence-linked weekly report with RAG, metrics, risks, decisions, and owners. Never invent missing data.
