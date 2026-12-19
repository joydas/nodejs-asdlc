# Specification: Service version endpoint

## Status

Approved by operator 2026-12-19, pending final edit review.

## Outcome

API clients and operators can identify which service and release is responding by calling `GET /version`.

## Scope

- Add a read-only `GET /version` endpoint to the sample Fastify service.
- Return the service name and version as JSON, sourced from the service's package metadata.
- Keep the endpoint independent of environment configuration and external services.

## Non-goals

- Exposing build commit, build timestamp, deployment, runtime, or dependency details.
- Changing health or readiness behavior.
- Adding authentication, configuration variables, dependencies, or a version management process.

## Proposed API contract

`GET /version` returns HTTP `200` with `Content-Type: application/json` and this body:

```json
{
  "name": "node-service-template",
  "version": "0.1.0"
}
```

The values above reflect the current `package.json` metadata and must not be duplicated as independent literals in the route. At startup, the service reads `package.json` once using `fs`, resolving its path from `import.meta.url`. This works from both `src/` during development and `dist/` after build. The route reports the metadata bundled with the service artifact. Do not use a JSON import or `npm_package_version`.

`tsconfig.build.json` compiles `src/**/*.ts` into `dist/` and does not copy package metadata. The runtime image must therefore make the root `package.json` reachable from `dist/`. The current Dockerfile runtime stage copies `package.json` to `/app/package.json`, adjacent to `/app/dist`; this satisfies the planned path resolution. The Dockerfile is **UNVERIFIED locally** because Docker is unavailable; CI is the planned verifier. No Dockerfile change is currently identified as necessary.

## Decision

The route's service name and version come from a single startup read of the root `package.json`, using filesystem access and a path resolved relative to `import.meta.url`. This keeps values tied to the built artifact and avoids separate route literals, JSON module import behavior, or reliance on `npm_package_version`.

## Assumptions and unresolved decisions

- **Confirmed by operator:** The response shape is `{ "name", "version" }`.
- **Confirmed by operator:** The endpoint is unauthenticated for this template.
- **Unresolved:** None for the template specification. Docker runtime packaging remains locally unverified, as noted above.

## Acceptance criteria

1. **Given** the service app is built, **when** a client sends `GET /version`, **then** the service responds with status `200`, JSON content type, and an object whose `name` and `version` equal the service package metadata.
2. **Given** the service app is built, **when** a client requests `/version`, **then** the response does not include additional environment, build, or dependency details.
3. **Given** the built output from `npm run build` is started with `node dist/server.js`, **when** a client sends `GET /version`, **then** the service responds with status `200` and the same body defined above.

## Quality and operational requirements

- The handler must be read-only, deterministic, and have no external-service dependency.
- Serving the endpoint must make no network calls and depend on no mutable runtime state.
- The endpoint must not expose secrets, environment variables, or personal data.
- No new environment variable, dependency, or data store is expected.
- There is no material availability impact; package metadata is part of the built service artifact.

## Risks

- **Build-output path resolution:** `package.json` must resolve from both `src/` and `dist/`.
- **Docker runtime packaging:** The Docker runtime stage must copy `package.json`. The Dockerfile remains **UNVERIFIED locally**; CI is the verifier.
- **Version disclosure:** Version information can aid fingerprinting. This is accepted for the template; real deployments may restrict access.

## Test approach

- Add an in-process Fastify integration test using `app.inject()` that checks status, JSON content type, and exact name/version values. The test must independently read `package.json`, not use the route's metadata loader.
- Assert that the response has only the approved `name` and `version` properties.
- Run the focused integration test, then `npm run check` and `npm run build` as required by the repository definition of done.

## Rollout and rollback

- Rollout with the regular service release; no configuration or migration is required.
- Rollback by reverting the route and its test. Existing endpoints are unaffected.

## Dependencies and readiness

- No external dependencies.
- Ready for implementation after human approval and confirmation of the assumptions above, in line with `docs/definition-of-ready.md`.
