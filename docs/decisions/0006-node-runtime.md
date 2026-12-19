# ADR 0006: Pin Node 24 and check Node 24/26 in CI

- Status: Accepted
- Date: 2026-12-18
- Decision owners: Platform

## Context and problem statement

Choose a default runtime pin while exercising the service across supported LTS lines.

## Decision drivers

- Repeatable local development on the Node 24 LTS line.
- Compatibility evidence across the previous and current LTS lines.
- Keep the container base on the default runtime line.

## Considered options

1. Pin Node 24 and test Node 24 plus 26 in CI.
2. Pin Node 26 and test Node 24 plus 26 in CI.

## Decision outcome

Pin Node major 24 in `.nvmrc` so version managers select the Node 24 line. In `package.json`, allow Node `>=24 <25` or `>=26 <27`. The Phase 5 CI matrix will test Node 24 and 26 LTS lines. Node 25 is excluded because it is EOL. The Dockerfile uses `node:24-slim`, the maintained major-line image tag. Docker is unavailable locally, so the Docker build remains UNVERIFIED until Phase 5 CI runs.

## Consequences

### Positive

- Developers stay on the Node 24 major while receiving patch/minor updates through their version manager.
- CI will detect regressions on both supported LTS majors.

### Negative

- Node 26 behavior is verified in CI, not the default local setup.
- `node:24-slim` can advance within the major line; Docker image tag and build remain unverified locally until CI runs.
