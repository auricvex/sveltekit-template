# Observability

Status: wired. `@auricvex/spectro` 0.1.0 (plus its
`@opentelemetry/api` peer) collects traces, logs, and metrics
over OTLP/HTTP. README "Observability" is the full operator
documentation; AGENTS.md §2 and §8 carry the binding rules.
This page is the short version so the two cannot drift far.

## Wiring

- `src/instrumentation.server.ts` — server `init()`. Endpoint
  and credentials come from the server environment only
  (`OTEL_EXPORTER_OTLP_ENDPOINT`,
  `OTEL_EXPORTER_OTLP_HEADERS` — the latter a secret, never
  client-side). The relay auth choice also lives here, and
  nowhere else.
- `src/hooks.server.ts` — `sequence(spectroHandle, appHandle)`,
  spectro first, plus spectro `handleError` (generic message +
  `errorId` on `App.Error`). Relay requests (`/__spectro/v1/*`)
  bypass application hooks, including the security headers.
- `src/hooks.client.ts` — browser `init()` + `handleError`,
  relay default `/__spectro` (same origin, covered by CSP
  `connect-src 'self'`; nothing was loosened). The root layout
  wires `spectroNavigation` for exact route patterns.
- `vite.config.ts` — `tracing: { server: true }` (SvelteKit
  native tracing), kept in agreement with spectro's
  `sveltekit.nativeTracing` default.

## Defaults that matter

- **No endpoint = console-only.** Exactly one startup log line
  says telemetry is NOT being exported; there is no localhost
  collector default. Set `OTEL_EXPORTER_OTLP_ENDPOINT` (base
  URL, `/v1/*` appended) to export. `OTEL_SERVICE_NAME`
  overrides the server service name (default: the project name,
  carried by `scripts/rename.sh`); the browser cannot read
  server environment, so update the `serviceName` literal in
  `src/hooks.client.ts` if the override differs. `OTEL_*` is
  read and validated by spectro at startup and deliberately not
  declared in `src/env.ts`.
- **Relay fail-closed.** Neither `relayAuth` nor
  `allowAnonymousRelay` is set: browser telemetry is rejected
  and dropped until the app chooses — `503`
  (`relay_unavailable`) with no endpoint, `403`
  (`relay_auth_not_configured`) with one, each with a warn-once
  stderr line and diagnostics counters the template does not
  expose. Session apps write `relayAuth` validating their own
  session (example shape in `src/instrumentation.server.ts`;
  no fake auth ships). Public sites with no sessions may opt
  in with `allowAnonymousRelay: true` after reading spectro's
  relay-security documentation (`docs/relay-security.md` in
  the spectro-js repository). Set exactly one; auth wins if
  both are set.
- **Vercel/serverless is unverified** upstream and in this
  template. spectro 0.1.0 is verified with SvelteKit 3.5.2 +
  `adapter-node`; verify telemetry arrives from your own
  Vercel deployment before relying on it there.

Never log secrets, tokens, or request bodies; spectro redacts
before export, but that is a safety net, not a licence.
