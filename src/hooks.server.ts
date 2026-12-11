import { building } from '$app/env';
import { sequence, type Handle } from '@sveltejs/kit/hooks';
import { handle as spectroHandle, handleError } from '@auricvex/spectro/sveltekit';
import { apiMode } from '#lib/server/api/index.js';

// Fail fast at startup on a misconfigured backend (production with
// neither API_BASE_URL nor API_STUB=true) instead of discovering it
// on the first page load. Skipped while building: the build must not
// depend on runtime environment. Stub mode logs its warning here.
if (!building) {
	apiMode();
}

/**
 * Baseline security headers on every response. The Content-Security-
 * Policy itself is configured in vite.config.ts, where SvelteKit can
 * add nonces/hashes for the inline scripts and styles it generates.
 */
const appHandle: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('X-Frame-Options', 'DENY');
	response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
	return response;
};

/**
 * spectro runs first so relay interception (`/__spectro/v1/*`) and
 * request timing wrap the whole application chain. Relay requests
 * therefore bypass `appHandle` — including its security headers —
 * entirely; spectro answers them itself (`application/json`,
 * `cache-control: no-store`), and `relayAuth` in
 * `src/instrumentation.server.ts` is the only auth point for relay
 * traffic. Application responses keep the headers above unchanged.
 */
export const handle = sequence(spectroHandle, appHandle);

/**
 * spectro records the failure and returns a generic message with
 * an `errorId` (the trace ID, declared on `App.Error` in
 * `src/app.d.ts`) a user can quote; internal messages never reach
 * the client.
 */
export { handleError };
