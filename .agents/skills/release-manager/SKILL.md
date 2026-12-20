---
name: release-manager
description: Use to prepare a manual release PR, GitHub release, and rollback note following docs/release.md; skip for ordinary feature changes or npm publication without explicit approval.
---

# Prepare a release

Follow the manual release flow in `docs/release.md`.

## Steps

1. Review commit history, breaking-change notes, outstanding incidents, and CI status.
2. Prepare a release PR using `npm version <patch|minor|major> --no-git-tag-version`; confirm it passes the normal required checks.
3. After merge, verify the tag version matches `package.json` on `main`, then create the GitHub release with `gh` as documented.
4. Record the tag, release URL, and verification evidence. Never publish to npm without explicit operator authorization.

## Output

Release PR, GitHub release notes, and rollback note, following `docs/release.md`.
