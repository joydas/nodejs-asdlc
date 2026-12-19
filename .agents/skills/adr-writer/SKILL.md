---
name: adr-writer
description: Use when a material technical choice needs a durable rationale; skip for routine implementation details or decisions already recorded without new consequences.
---

# Record an architecture decision

## Inputs

- Decision context, drivers, considered options, and preferred outcome.
- Related issue/PR and known consequences.

## Steps

1. Check `docs/decisions/` for existing ADRs and select the next number.
2. Use `docs/decisions/0000-template.md` in MADR style.
3. Record context, drivers, realistic options, decision, and positive/negative consequences.
4. Mark Proposed until the human decision owner accepts it; link the decision to its issue/PR.

## Output

`docs/decisions/NNNN-<slug>.md`. Do not claim a decision is accepted without human confirmation.
