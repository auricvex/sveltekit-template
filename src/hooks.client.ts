import { handleError, init } from '@auricvex/spectro/sveltekit/client';

/**
 * Browser telemetry: navigation, Web Vitals, errors, and fetch
 * spans, posted as OTLP/JSON to the same-origin relay (default
 * `/__spectro`, so CSP `connect-src 'self'` already covers it).
 * The browser config has no credential fields by construction:
 * upstream credentials exist only in the server environment
 * (`OTEL_EXPORTER_OTLP_HEADERS`). The relay is fail-closed until
 * the server chooses `relayAuth` or `allowAnonymousRelay` — see
 * `src/instrumentation.server.ts`; until then browser telemetry
 * is rejected by the relay and dropped.
 *
 * Keep `serviceName` in sync with the server placeholder in
 * `src/instrumentation.server.ts` (the rename script replaces
 * both). The browser cannot read the server-only
 * `OTEL_SERVICE_NAME` override, so if that variable renames the
 * service, update this literal to match.
 */
init({ serviceName: 'sveltekit-template' });

export { handleError };
