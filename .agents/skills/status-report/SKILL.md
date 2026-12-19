---
name: status-report
description: Use for a weekly delivery report grounded in GitHub issues/PRs and dated evidence; skip when source data is unavailable or the request is a one-off code status question.
---

# Prepare a weekly delivery report

## Inputs

- Week `YYYY-WW`, repository, and GitHub access to issues, PRs, labels, and releases.
- Any known incidents, decisions, or schedule baselines.

## Steps

1. Confirm date range and data access; use `gh` CLI or `scripts/metrics.mjs` when available.
2. Calculate RAG for scope, schedule, quality, and risk; state assumptions and sample sizes.
3. Summarize throughput, blockers, decisions needed, and changes since prior week.
4. Separate measured data from forecasts and unverified operator updates.
5. Save as `docs/status/YYYY-WW.md` using the status template in `docs/agent-setup.md`.

## Output

Evidence-linked weekly report with RAG, metrics, risks, decisions, and owners. Never invent missing data.
