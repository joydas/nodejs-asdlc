# Delivery status — YYYY-WW

| Dimension | RAG                           | Criteria                                                                                                                                                                                                                                                                                      | Evidence / variance | Owner / action |
| --------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | -------------- |
| Scope     | Green / Amber / Red           | Green: committed scope on track, no material churn. Amber: manageable scope change or acceptance gap. Red: critical scope cannot be delivered or accepted.                                                                                                                                    |                     |                |
| Schedule  | Green / Amber / Red / Missing | Use milestones as the baseline. Green: milestones on baseline. Amber: forecast slip up to one period with recovery plan. Red: material milestone missed or no credible recovery plan. If there are no milestones, use `Missing: no milestone baseline`; never rate absence of evidence Amber. |                     |                |
| Quality   | Green / Amber / Red           | Green: required checks pass and no unresolved high-severity defect. Amber: recoverable check/defect issue with owner and date. Red: required gate failing or severe defect without containment.                                                                                               |                     |                |
| Risk      | Green / Amber / Red           | Green: no unowned high-impact risk. Amber: high-impact risk has mitigation and owner. Red: high-impact risk is unmitigated or has materialized.                                                                                                                                               |                     |                |

RAG values are proposed by the agent and confirmed by the operator. Every RAG cell must cite its evidence. Inputs include the complete PR and issue JSON outputs, all-milestones API output, and metrics output pasted by the operator. If repo text contradicts pasted evidence, state the contradiction. Decisions needed must be framed as choices with options and a recommendation, not `confirm X`.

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
