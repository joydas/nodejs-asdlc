---
name: status-report
description: Use for a weekly delivery report grounded in dated evidence and operator-run metrics; skip when source data is unavailable or the request is a one-off code status question.
---

# Prepare a weekly delivery report

## Inputs

- Week `YYYY-WW`, repository, and GitHub access to issues, PRs, labels, and releases.
- Any known incidents, decisions, or schedule baselines.

## Steps

1. Ask the operator to run `npm run metrics` for the report range and provide the complete output; never claim numbers that were not observed.
2. Calculate RAG for scope, schedule, quality, and risk using `docs/status-report-template.md` criteria; state assumptions and sample sizes.
3. Summarize throughput, blockers, decisions needed, and changes since prior week.
4. Separate measured data from forecasts and unverified operator updates.
5. Paste the observed metrics output and save as `docs/status/YYYY-WW.md` using `docs/status-report-template.md`.

## Output

Evidence-linked weekly report with RAG, metrics, risks, decisions, and owners. Never invent missing data.
