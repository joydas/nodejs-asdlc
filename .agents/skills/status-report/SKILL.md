---
name: status-report
description: Use when preparing a weekly delivery report from repo evidence plus operator-pasted gh PR, issue and milestone lists and metrics output; skip when those sources are unavailable or the request is a one-off code status question.
---

# Prepare a weekly delivery report

## Inputs

- Inputs the agent reads from the repo: `docs/raid.md`, `docs/specs/*.md` (including `*.tasks.md`), the ADR list in `docs/decisions/`, and `docs/process.md`.
- Inputs the operator pastes: complete output of `gh pr list --state all --limit 30 --json number,title,state,mergedAt,labels`, `gh issue list --state all --limit 30 --json number,title,state,labels,milestone`, `gh api repos/<owner>/<repo>/milestones?state=all`, and `npm run metrics -- --since <date>`.
- Week `YYYY-WW` and repository.

## Steps

1. Read the repo inputs and use the operator-pasted outputs; do not depend on `docs/PROGRESS.md`.
2. Use milestones as the schedule baseline. If there are no milestones, set Schedule to `Missing: no milestone baseline`; never rate absence of evidence Amber. Propose a RAG for scope, quality, and risk using `docs/status-report-template.md` criteria. Label each value `Proposed` and cite evidence in every RAG cell (issue/PR numbers, RAID IDs, spec file, milestone, and/or metric with its n).
3. Use `Missing` only when relevant evidence is truly absent from both repo files and pasted output, and state exactly what is needed.
4. Derive decisions needed from open RAID items and pending ADR follow-ups, naming the owner and impact if delayed. Phrase each as a choice with options and a recommendation, not `confirm X`.
5. Summarize throughput, blockers, and changes since prior week by reading earlier files in `docs/status/` if they exist; if none exist, state `no prior report`. Do not carry stale repo text into the report: if a repo file contradicts pasted evidence, say so. Never state figures absent from repo files and pasted output. Carry `insufficient data` and `no incidents` wording through unchanged.
6. Paste the observed metrics output and output the report in chat; save it to `docs/status/YYYY-WW.md` only when the operator asks and the session can write files, using `docs/status-report-template.md`.

## Output

Evidence-linked weekly report with RAG, metrics, risks, decisions, and owners. Never invent missing data.
