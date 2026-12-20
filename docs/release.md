# Manual release flow

There is no `npm run release` script; releases follow this document.

1. Open a release PR that bumps the version with `npm version <patch|minor|major> --no-git-tag-version`. The PR must pass the normal required checks.
2. After the PR merges, verify that the tag version to be created matches the `package.json` version on `main`.
3. From an up-to-date `main` (`git pull` first), create the GitHub release and tag with `gh release create vX.Y.Z --target main --generate-notes --title vX.Y.Z`.
4. If rollback is needed, revert the release PR and create a new patch release.

The ruleset covers branches only, so tags are not blocked by it. Never publish to npm without explicit operator authorization.
