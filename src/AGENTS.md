# Source Instructions

- Keep `server.ts` limited to process startup, validated config, listen, and signal handling.
- Build routes/plugins in `app.ts`; keep error responses centralized and avoid leaking internal errors.
- Parse configuration through Zod in `src/config/`; fail fast before opening the listener.
- Use structured Pino logs and the request ID; redact credentials and never log PII or secret values.
- Add route validation before accepting request data. Do not bypass types with `any` or unsafe casts.
- Add or update tests and docs with behavior changes; run `npm run check` and `npm run build`.
