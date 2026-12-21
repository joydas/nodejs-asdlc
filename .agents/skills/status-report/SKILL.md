---
name: status-report
description: Use for weekly delivery reports from repository evidence and operator-pasted GitHub and metrics output.
---

# Prepare a weekly delivery report

## Inputs

- Inputs the agent reads from the repo: `docs/raid.md`, `docs/specs/*.md` (including `*.tasks.md`), the ADR list in `docs/decisions/`, and `docs/process.md`.
- Inputs the operator pastes: complete output of `gh pr list --state all --limit 30 --json number,title,state,mergedAt,labels`, `gh issue list --state all --limit 30 --json number,title,state,labels,milestone`, `gh api repos/<owner>/<repo>/milestones?state=all`, and `npm run metrics -- --since <date>`.
- Week `YYYY-WW` and repository.

## Steps

1. Read the repo inputs and use the operator-pasted outputs; do not depend on `docs/PROGRESS.md`.
2. Use milestones as the schedule baseline. Apply the evidence rule to all four dimensions: when evidence needed to rate a dimension is absent from both repo files and pasted output, set its value to `Missing: <what is needed>`; never propose Green, Amber, or Red without evidence. Any Proposed rating must cite supporting evidence present in the inputs (issue/PR numbers, RAID IDs, spec file, milestone, and/or metric with its n).
3. Report a contradiction only when two sources make conflicting claims; absence of evidence is not a contradiction.
4. Derive decisions needed from open RAID items and pending ADR follow-ups, naming the owner and impact if delayed. Phrase each as a choice with options and a recommendation, not `confirm X`.
5. Summarize throughput, blockers, and changes since prior week by reading earlier files in `docs/status/` if they exist; if none exist, state `no prior report`. Do not carry stale repo text into the report: if two sources make conflicting claims, say so; absence of evidence is not a contradiction. Never state figures absent from repo files and pasted output. Carry `insufficient data` and `no incidents` wording through unchanged.
6. Paste the observed metrics output and output the report in chat; save it to `docs/status/YYYY-WW.md` only when the operator asks and the session can write files, using `docs/status-report-template.md`.

## Output

Evidence-linked weekly report with RAG, metrics, risks, decisions, and owners. Never invent missing data.
