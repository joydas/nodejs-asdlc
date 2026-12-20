# Node Service Template

A Windows-friendly Node.js service starter with TypeScript, Fastify, structured logging, validation, tests, and delivery guardrails.

## Quickstart

1. Install Node.js `24` LTS and npm `11.x`. Node 26 is also covered by the planned CI compatibility matrix.
2. Copy `.env.example` to `.env` and adjust local values as needed.
3. Run `npm ci`.
4. Run `npm run dev` and open `http://127.0.0.1:3000/health`.
5. Run `npm run check` before opening a pull request.

The service also provides `GET /version`, which returns the service package name and version as JSON.

## Scripts

| Script                    | Purpose                                                 |
| ------------------------- | ------------------------------------------------------- |
| `dev`                     | Run the TypeScript service with reload                  |
| `build`                   | Compile to `dist/`                                      |
| `start`                   | Run compiled production output                          |
| `lint` / `lint:fix`       | Check / fix ESLint findings                             |
| `format` / `format:check` | Format / verify formatting                              |
| `typecheck`               | Strict TypeScript check                                 |
| `test` / `test:watch`     | Run tests once / in watch mode                          |
| `test:coverage`           | Run V8 coverage with enforced thresholds                |
| `metrics`                 | Report delivery metrics from GitHub or offline fixtures |
| `check`                   | Single definition-of-done command                       |

## Architecture

```mermaid
 C4Context
  title System Context
  Person(client, "API client")
  System(api, "Node service", "Fastify HTTP API")
  Rel(client, api, "HTTPS/JSON")
```

```mermaid
 C4Container
  title Service Containers
  Container(api, "HTTP process", "Node.js + Fastify", "Routes, validation, errors")
  ContainerDb(config, "Environment", "Validated config", "Zod parsed at startup")
  Container(logger, "Structured logger", "Pino", "Request-correlated JSON logs")
  Rel(api, config, "Reads at startup")
  Rel(api, logger, "Writes request and service logs")
```

See [architecture](docs/architecture.md), [runbook](docs/runbook.md), and [test strategy](docs/test-strategy.md).
Dependency audit severity handling is defined in [dependency policy](docs/dependency-policy.md).

## Working with agents

Read `AGENTS.md` before changing code. Use repository skills under `.agents/skills` for repeatable workflows. Keep the issue/spec, tests, docs, and PR evidence in sync. A human approves specifications and merges.

## Security

Never commit real environment files, credentials, or personal data. See [SECURITY.md](SECURITY.md) for reporting.
