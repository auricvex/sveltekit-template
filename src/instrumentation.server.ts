import { init } from '@auricvex/spectro/node';

/**
 * Observability: spectro collects traces, logs, and metrics over
 * OTLP/HTTP. The endpoint and its credentials come from the server
 * environment only (`OTEL_EXPORTER_OTLP_ENDPOINT` /
 * `OTEL_EXPORTER_OTLP_HEADERS`, see `.env.example`) — never from
 * code, and never anywhere near the browser bundle. With no
 * endpoint configured spectro is console-only: it logs exactly one
 * line at startup saying telemetry is NOT being exported, and it
 * never defaults to a localhost collector. That is the template
 * default, so a fresh project exports nothing until an operator
 * configures an endpoint.
 *
 * The browser-telemetry relay (`/__spectro/v1/*`, intercepted in
 * `hooks.server.ts`) is FAIL-CLOSED as shipped: neither `relayAuth`
 * nor `allowAnonymousRelay` is set below. Until you choose one,
 * browser telemetry is rejected and dropped — server telemetry is
 * unaffected. How that shows up, exactly:
 *
 * - No endpoint configured: relay requests answer `503`
 *   (`relay_unavailable`) and spectro warns once on stderr that
 *   the relay has nowhere to forward browser telemetry.
 * - Endpoint configured, still no auth choice: spectro warns once
 *   on stderr (when the relay handler is first created, on the
 *   first relay request) that the relay is fail-closed, and relay
 *   requests answer `403` (`relay_auth_not_configured`).
 * - Either way the rejections are counted in spectro diagnostics
 *   (`relayRequests` / `relayRejected`); the template does not
 *   expose diagnostics on an endpoint, so the stderr warning and
 *   the relay response status are what an operator sees.
 *
 * Choosing, once your app knows what it is:
 *
 * - App with sessions: set `relayAuth` validating your session
 *   properly (signature, expiry, revocation). That callback is
 *   application code you write — the template has no auth to call,
 *   so the shape below is an example, not running code:
 *
 *     relayAuth: async (request) => {
 *       const session = await getSession(request); // your code
 *       return session ? { subjectId: session.userId } : false;
 *     },
 *
 *   `relayAuth` is the only auth point for relay traffic: relay
 *   requests bypass application hooks (spectro runs first in
 *   `sequence`), so no session hook has run before it, and
 *   spectro never derives identity from cookies itself.
 * - Public site with no sessions: opt in with the one line
 *   `allowAnonymousRelay: true`. Anyone who can reach the site
 *   can then submit browser telemetry; rate limits, validation,
 *   redaction, and canonicalization bound abuse but do not prevent
 *   forged telemetry or upstream cost. Read spectro's
 *   relay-security documentation before enabling it.
 *
 * Set exactly one of the two: if both are set, `relayAuth` wins
 * and anonymous mode is ignored.
 */
init({
	// Explicit config wins over `OTEL_*` environment variables in
	// spectro, so the override is read here: `OTEL_SERVICE_NAME`
	// (server environment) wins, otherwise the placeholder below.
	// The placeholder is the project name, so `scripts/rename.sh`
	// carries it to a renamed project. Keep it in sync with the
	// literal in `src/hooks.client.ts` — the browser cannot read
	// server environment, so if `OTEL_SERVICE_NAME` differs from
	// the placeholder, update the client literal to match or
	// browser and server telemetry will report different services.
	serviceName: process.env.OTEL_SERVICE_NAME?.trim() || 'sveltekit-template',
	sveltekit: {
		// Fail-closed by default: no `relayAuth`, no
		// `allowAnonymousRelay`. See the header comment for the
		// two ways to open the relay and what happens until then.
	}
});
