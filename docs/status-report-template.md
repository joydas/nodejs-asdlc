# Delivery status — YYYY-WW

| Dimension | RAG                           | Criteria                                                                                                                                                                                                                                                                                                                | Evidence / variance | Owner / action |
| --------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | -------------- |
| Scope     | Green / Amber / Red / Missing | Green: committed scope on track, no material churn. Amber: manageable scope change or acceptance gap. Red: critical scope cannot be delivered or accepted. If evidence needed to rate this dimension is absent from repo files and pasted output, use `Missing: <what is needed>`.                                      |                     |                |
| Schedule  | Green / Amber / Red / Missing | Use milestones as the baseline. Green: milestones on baseline. Amber: forecast slip up to one period with recovery plan. Red: material milestone missed or no credible recovery plan. If evidence needed to rate this dimension is absent from repo files and pasted output, use `Missing: <what is needed>`.           |                     |                |
| Quality   | Green / Amber / Red / Missing | Green: required checks pass and no unresolved high-severity defect. Amber: recoverable check/defect issue with owner and date. Red: required gate failing or severe defect without containment. If evidence needed to rate this dimension is absent from repo files and pasted output, use `Missing: <what is needed>`. |                     |                |
| Risk      | Green / Amber / Red / Missing | Green: no unowned high-impact risk. Amber: high-impact risk has mitigation and owner. Red: high-impact risk is unmitigated or has materialized. If evidence needed to rate this dimension is absent from repo files and pasted output, use `Missing: <what is needed>`.                                                 |                     |                |

RAG values are proposed by the agent and confirmed by the operator. A Proposed Green, Amber, or Red rating must cite supporting evidence present in the inputs; never propose a color rating without that evidence. For any dimension lacking the evidence needed to rate it, use `Missing: <what is needed>`. Inputs include the complete PR and issue JSON outputs, all-milestones API output, and metrics output pasted by the operator. Report a contradiction only when two sources make conflicting claims; absence of evidence is not a contradiction. Decisions needed must be framed as choices with options and a recommendation, not `confirm X`.

## Delivery metrics

Paste the complete output from `npm run metrics -- --since YYYY-MM-DD --until YYYY-MM-DD` below. The operator runs the command and provides its observed output; agents must not claim metric values they did not see.

```text
Paste metrics output here.
```

## Decisions needed

| Decision | Needed by | Owner | Impact if delayed |
| -------- | --------- | ----- | ----------------- |
|          |           |       |                   |

## Next period

- Planned outcomes:
- Dependencies and risks:
- Owners and target dates:
