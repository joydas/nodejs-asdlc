---
name: release-manager
description: Use to prepare a release-please version/changelog/release PR and rollback note; skip for ordinary feature changes or npm publication without explicit approval.
---

# Prepare a release

## Inputs

- Merged Conventional Commits since the last release and current release configuration.
- Release owner approval and deployment/rollback policy.

## Steps

1. Review commit history, breaking-change notes, outstanding incidents, and CI status.
2. Run the configured release-please flow and inspect version/changelog/release-note changes.
3. Confirm the release PR includes migrations, operational impacts, and rollback steps.
4. Request human review; do not publish to npm or deploy without explicit approval.
5. After an approved release, record tag, release URL, and verification evidence.

## Output

Release PR/release notes and rollback note. Never create an unapproved external release.
