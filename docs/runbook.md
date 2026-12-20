# Runbook

## Start

- Local development: `npm ci`, then `npm run dev`.
- Production-like local: `npm run build`, then `npm start`.
- Container: `docker compose up --build`.

## Stop

Send SIGINT (Ctrl+C) or SIGTERM. The server closes Fastify and its connections before exiting.

## Health checks

- Liveness: `GET /health` returns `200 {"status":"ok"}`.
- Readiness: `GET /ready` returns `200 {"status":"ready"}` once listening.
- Version: `GET /version` returns the service package name and version as JSON.
- Logs are JSON with request IDs; do not log tokens, credentials, or personal data.

## Rollback

1. Stop rollout and identify the last known-good image or release tag.
2. Redeploy that immutable version using the deployment platform's rollback procedure.
3. Verify `/health` and `/ready`, review error rate and logs, and record the incident.
4. Open a follow-up issue with impact, root cause, and regression coverage.

## On-call basics

Check deployment history, readiness, recent error logs, dependency alerts, and upstream availability. Escalate suspected security incidents through `SECURITY.md`; preserve evidence and avoid sharing secrets in issues or logs.
