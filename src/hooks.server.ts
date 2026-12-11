import { building } from '$app/env';
import type { Handle } from '@sveltejs/kit/hooks';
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
export const handle: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('X-Frame-Options', 'DENY');
	response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
	return response;
};
