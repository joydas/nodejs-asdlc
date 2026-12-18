# Architecture

## System context (C4 L1)

```mermaid
C4Context
  title System Context
  Person(client, "API client", "Calls service endpoints")
  System(api, "Node service", "HTTP API")
  Rel(client, api, "HTTPS / JSON")
```

## Containers (C4 L2)

```mermaid
C4Container
  title Node service containers
  Container(process, "API process", "Node.js + Fastify", "Routes and HTTP lifecycle")
  Container(config, "Configuration", "Zod", "Validates environment on startup")
  Container(logger, "Logging", "Pino", "Structured JSON and request IDs")
  Rel(process, config, "Loads before listen")
  Rel(process, logger, "Writes request and service logs")
```

## Boundaries

- `src/server.ts` owns process startup, listen, and signal handling.
- `src/app.ts` builds the Fastify application and registers routes/central error handling.
- `src/config/` parses configuration once and fails fast on invalid input.
- `src/lib/` contains shared infrastructure without business-specific policy.
- Request schemas and domain behavior belong close to their route or feature module as the service grows.
