# Observability recipe

> Status: planned, not yet wired. The library this recipe uses,
> `@auricvex/spectro`, is not published to npm yet, so the template
> deliberately carries no observability dependency today. This page
> records the intended wiring so it can be added in one small commit
> once the package is available. Do not add a git dependency for it
> in the meantime.

## Intended wiring

spectro collects OpenTelemetry traces, logs, and metrics over OTLP
and is silent until an endpoint is configured, so it is safe to ship
in the template with observability off by default.

Once `@auricvex/spectro` is on npm:

1. Add it as a dependency.
2. Wire the server side from the `@auricvex/spectro/sveltekit`
   subpath (request instrumentation in the server hooks).
3. Wire the browser side from the
   `@auricvex/spectro/sveltekit/client` subpath.
4. Document the endpoint environment variable in `.env.example` and
   `src/env.ts`, following the `API_BASE_URL` pattern: optional,
   validated at startup, unset means silent.
5. Extend the e2e suite with a check that the app behaves identically
   with no endpoint configured.

Until then, keep server logging structured and minimal, and never log
secrets, tokens, or request bodies.
