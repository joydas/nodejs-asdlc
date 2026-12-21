# Implementation task plan: Service version endpoint

| #   | Task                                                                                                                                                                                                                                                                                                               | Acceptance criteria | Depends on | Estimate          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------- | ---------- | ----------------- |
| 1   | **Add integration coverage for `GET /version`.** In `tests/integration/`, use Fastify `app.inject()` to check status `200`, JSON content type, exact `name` and `version` values from an independent read of `package.json`, and that the response has only those two properties.                                  | AC1, AC2            | —          | S                 |
| 2   | **Implement `GET /version` in `src/app.ts`.** Read the root `package.json` once at startup using filesystem access and a path relative to `import.meta.url`. Keep path resolution valid from both `src/` and `dist/`; return only the package name and version. Do not use a JSON import or `npm_package_version`. | AC1, AC2, AC3       | 1          | M                 |
| 3   | **Update endpoint documentation.** Update the README with the new endpoint and update any other document that lists service endpoints.                                                                                                                                                                             | AC1                 | 2          | S                 |
| 3a  | **Verify locally.** Run the focused integration test, `npm run check`, and `npm run build`; start the built service with `node dist/server.js` and verify `GET /version` returns the specified response.                                                                                                           | AC1, AC2, AC3       | 2          | S                 |
| 3b  | **Done.** CI `docker-build` verifies packaging and `GET /version` in the image (since PRs #1/#9).                                                                                                                                                                                                                  | AC3                 | 3a         | S; owner: Phase 5 |

## Sequence and estimates

- Sequence: 1 → 2 → 3, with 3a after 2; 3b is a non-blocking follow-up.
- Estimates use the S/M/L scale. Total implementation estimate, excluding the non-blocking follow-up: 1 small + 1 medium + 2 small tasks.

## Risks

- Path resolution must work from both `src/` and `dist/`.
- CI `docker-build` verifies packaging and `GET /version` in the image (since PRs #1/#9).
- Version disclosure can aid fingerprinting. This is accepted for the template; real deployments may restrict access.

## Rollout and rollback

- Roll out with the regular service release.
- Roll back by reverting the endpoint and its test. Existing endpoints are unaffected.
