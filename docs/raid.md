# RAID log

The entries below are pre-filled from project history. Update status, owner, and date as evidence changes.

## Risks

| ID   | Description                                                                                                                                                                        | Owner    | Impact      | Likelihood | Mitigation/next step                                                                    | Status | Date       |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------- | ---------- | --------------------------------------------------------------------------------------- | ------ | ---------- |
| R-01 | Future private client repositories on a Free plan may lack enforceable rulesets. This template repository is public with an enforced ruleset. _(Pre-filled from project history.)_ | Operator | High        | Medium     | For private client repos, use documented manual gates where enforcement is unavailable. | Open   | 2026-12-20 |
| R-02 | Superseded by R-03. _(Pre-filled from project history.)_                                                                                                                           | Platform | Medium      | Medium     | Refer to R-03.                                                                          | Merged | 2026-12-20 |
| R-03 | Deferred major upgrades: eslint 10, pino 10, typescript 7 ignored in dependabot.yml; ESLint 9 is unsupported.                                                                      | Platform | Medium-high | Medium     | Create a dedicated upgrade issue with a typescript-eslint compatibility check.          | Open   | 2026-12-21 |

## Decisions needed

| Decision                                   | Options                                                                                                                                       | Recommendation                                | Needed by                            | Owner    |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------ | -------- |
| Ruleset controls for private client repos. | Upgrade GitHub to Pro (about $4/month, unverified; confirm current price) \| accept hooks and CI as the only controls on private client repos | Pro before the first paid private client repo | Before the first private client repo | Operator |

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
