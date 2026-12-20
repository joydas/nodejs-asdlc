# ADR 0007: Use manual releases

Supersedes ADR 0005

- Status: Accepted
- Date: 2026-12-20
- Decision owners: Platform

## Context and problem statement

Release PRs created with `GITHUB_TOKEN` do not trigger workflows. The required `ci-gate` and `pr-title` checks would therefore never run for an automated release PR, preventing that PR from merging.

## Considered options

1. Use a personal access token (PAT) to create release PRs.
2. Use a GitHub App to create release PRs.
3. Create GitHub releases manually with `gh` after a normal version bump PR merges.
4. Create a version tag when the release PR merges.

## Decision outcome

Use manual releases with `gh`. A release PR updates the package version and passes the normal required checks. After it merges, an operator creates the GitHub release and tag with `gh release create`.

## Consequences

- Version and release creation require an operator.
- Automated changelog generation and version PRs are not provided.
- Revisit this decision when a project needs release automation.
