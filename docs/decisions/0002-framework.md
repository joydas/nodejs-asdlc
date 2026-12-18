# ADR 0002: Use Fastify for the HTTP service

- Status: Accepted
- Date: 2026-12-18
- Decision owners: Platform

## Context and problem statement

Select a small HTTP framework for reusable Node.js services with explicit validation and useful request logging.

## Decision drivers

- TypeScript support and schema-oriented request validation.
- Structured request logging and a small service surface.
- Mature ecosystem and clear plugin boundaries.

## Considered options

1. Fastify.
2. Express.

## Decision outcome

Use Fastify. Its schema-first approach and built-in structured request logging support the template's validation and observability goals. Zod remains the environment/config validator; route schemas should be added for request data as APIs grow.

## Consequences

### Positive

- In-process injection makes endpoint integration tests fast.
- Request IDs and structured logging are available at the framework boundary.

### Negative

- Teams familiar with Express need to learn Fastify's plugin and lifecycle model.
