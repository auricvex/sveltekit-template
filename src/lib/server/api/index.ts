import { API_BASE_URL, API_STUB } from '$app/env/private';
import { ApiError, createApiClient } from './client.js';
import { resolveApiMode, type ApiMode } from './config.js';
import { createItemsService, type ItemsService } from './items.js';
import { stubItems } from './stub.js';

export { ApiError } from './client.js';
export type { ApiClient, ApiErrorCode } from './client.js';
export type { ApiMode } from './config.js';
export type { ItemsService } from './items.js';

let cachedMode: ApiMode | undefined;
let stubWarningLogged = false;

/**
 * The resolved backend mode for this process. Resolution throws in
 * production when neither API_BASE_URL nor API_STUB=true is set, so
 * stub data is never served silently; hooks.server.ts calls this at
 * startup to fail fast. Stub mode logs a warning once, and the
 * layout shows a banner driven by this same value.
 */
export function apiMode(): ApiMode {
	cachedMode ??= resolveApiMode({
		apiBaseUrl: API_BASE_URL,
		apiStub: API_STUB,
		nodeEnv: process.env.NODE_ENV
	});
	if (cachedMode.kind === 'stub' && !stubWarningLogged) {
		stubWarningLogged = true;
		console.warn(
			cachedMode.explicit
				? '[api] API_STUB=true: serving in-repo stub data, not a real backend.'
				: '[api] API_BASE_URL is unset: serving in-repo stub data for ' +
						'development. Set API_BASE_URL for a real backend, or ' +
						'API_STUB=true to make stub mode explicit. Production ' +
						'refuses to start without one of them.'
		);
	}
	return cachedMode;
}

/**
 * Log an API failure server-side with its internal detail. Users
 * only ever see a generic message; backend error text stays here.
 */
export function logApiFailure(context: string, cause: unknown): void {
	if (cause instanceof ApiError) {
		console.error(
			`${context}: ${cause.message}${cause.detail ? ` Backend said: ${cause.detail}` : ''}`
		);
		return;
	}
	console.error(`${context}: ${cause instanceof Error ? cause.message : 'unknown error'}`);
}

/**
 * The env-bound example service. Real features follow the same
 * shape: a service factory here, env vars in src/env.ts, pages stay
 * thin.
 */
export function itemsService(): ItemsService {
	const mode = apiMode();
	const client = mode.kind === 'remote' ? createApiClient({ baseUrl: mode.baseUrl }) : null;
	return createItemsService(client, stubItems);
}
