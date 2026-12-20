# RAID log

The entries below are pre-filled from project history. Update status, owner, and date as evidence changes.

## Risks

| ID   | Description                                                                                    | Owner    | Impact | Likelihood | Mitigation/next step                                                                   | Status | Date       |
| ---- | ---------------------------------------------------------------------------------------------- | -------- | ------ | ---------- | -------------------------------------------------------------------------------------- | ------ | ---------- |
| R-01 | Free-plan private repositories lack enforceable rulesets. _(Pre-filled from project history.)_ | Operator | High   | Medium     | Verify plan constraints; use documented manual gates where enforcement is unavailable. | Open   | 2026-12-20 |
| R-02 | ESLint 9 is unsupported; major upgrade is pending. _(Pre-filled from project history.)_        | Platform | Medium | Medium     | Track the major upgrade and verify lint/config compatibility before changing versions. | Open   | 2026-12-20 |

## Assumptions

| ID   | Description                                                                      | Owner    | Impact | Likelihood | Mitigation/next step                                                                  | Status | Date       |
| ---- | -------------------------------------------------------------------------------- | -------- | ------ | ---------- | ------------------------------------------------------------------------------------- | ------ | ---------- |
| A-01 | Solo operator with zero required approvals. _(Pre-filled from project history.)_ | Operator | High   | High       | Revisit if contributors or approval requirements change; retain explicit human gates. | Active | 2026-12-20 |

## Issues

| ID   | Description                                                                                     | Owner    | Impact | Likelihood | Mitigation/next step                                                                 | Status | Date       |
| ---- | ----------------------------------------------------------------------------------------------- | -------- | ------ | ---------- | ------------------------------------------------------------------------------------ | ------ | ---------- |
| I-01 | Windows native sandbox does not enforce domain allowlists. _(Pre-filled from project history.)_ | Operator | High   | Medium     | Treat network access as unavailable; use approved operator-run commands when needed. | Open   | 2026-12-20 |

## Dependencies

| ID   | Description                                                                      | Owner    | Impact | Likelihood | Mitigation/next step                                                                        | Status | Date       |
| ---- | -------------------------------------------------------------------------------- | -------- | ------ | ---------- | ------------------------------------------------------------------------------------------- | ------ | ---------- |
| D-01 | GitHub Actions and Dependabot availability. _(Pre-filled from project history.)_ | Platform | High   | Medium     | Confirm repository and plan availability; retain local checks and manual dependency review. | Active | 2026-12-20 |
