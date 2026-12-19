# Test Instructions

- Use unit tests for pure/config logic and in-process Fastify injection for HTTP behavior.
- Name tests for observable behavior; arrange, act, assert with minimal fixtures.
- Cover success, validation/error, and boundary behavior relevant to acceptance criteria.
- Do not use snapshots as a substitute for explicit assertions; do not make tests pass by disabling them.
- Bug fixes require a regression test. Run the focused test first, then `npm run check`.
- Keep tests deterministic and isolated; do not depend on live external services unless an integration test explicitly owns that dependency.
