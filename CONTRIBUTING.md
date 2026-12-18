# Contributing

## Workflow

1. Start from an issue with clear acceptance criteria; create a short-lived branch such as `feat/123-add-version-route`.
2. Keep changes focused, usually below 400 changed lines; split unrelated work.
3. Follow the TDD loop and keep tests, docs, and ADRs current.
4. Run `npm ci`, `npm run check`, and `npm run build` before requesting review.
5. Open a pull request using the template. Explain risks and rollback, and disclose agent assistance.

Use Conventional Commits (for example `feat: expose service version`). Do not edit `package-lock.json` manually. Every new dependency needs an ADR line explaining its value.
