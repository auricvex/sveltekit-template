/**
 * Pure resolution of how the app reaches its backend. Kept free of
 * SvelteKit env imports so the rules are unit-testable; src/env.ts
 * validates raw values and src/lib/server/api/index.ts binds the
 * resolved mode to the process environment.
 *
 * The stub is opt-in, never a silent production fallback: it serves
 * only when API_STUB=true, or in non-production when nothing is
 * configured (with a loud warning from the caller). Production with
 * neither API_BASE_URL nor API_STUB=true fails fast instead of
 * serving demo data to real users.
 */

export type ApiMode = { kind: 'remote'; baseUrl: string } | { kind: 'stub'; explicit: boolean };

export interface ApiModeInput {
	apiBaseUrl: string | undefined;
	apiStub: boolean | undefined;
	nodeEnv: string | undefined;
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

/**
 * Validate and normalize an API base URL. Error messages describe
 * what is wrong without echoing the value: a base URL can carry
 * credentials in its userinfo, and errors end up in logs.
 */
export function validateApiBaseUrl(value: string, nodeEnv: string | undefined): string {
	let url: URL;
	try {
		url = new URL(value.trim());
	} catch {
		throw new Error(
			'API_BASE_URL is not a valid URL. Set it to an absolute http(s) URL, ' +
				'e.g. https://api.example.com.'
		);
	}
	if (url.protocol !== 'http:' && url.protocol !== 'https:') {
		throw new Error('API_BASE_URL must use http or https.');
	}
	if (url.username !== '' || url.password !== '') {
		throw new Error(
			'API_BASE_URL must not contain credentials. Send credentials as a ' +
				'header from the API client instead of embedding them in the URL.'
		);
	}
	if (nodeEnv === 'production' && url.protocol === 'http:' && !LOCAL_HOSTS.has(url.hostname)) {
		throw new Error(
			'API_BASE_URL must use https in production. Plain http is only ' +
				'allowed for localhost during development.'
		);
	}
	return value.trim().replace(/\/+$/, '');
}

/** Parse the API_STUB flag; anything but true/false is a config error. */
export function parseApiStub(value: string | undefined): boolean {
	if (value === undefined || value === '' || value === 'false') return false;
	if (value === 'true') return true;
	throw new Error('API_STUB must be "true" or "false".');
}

export function resolveApiMode(input: ApiModeInput): ApiMode {
	const baseUrl =
		input.apiBaseUrl === undefined || input.apiBaseUrl.trim() === ''
			? undefined
			: validateApiBaseUrl(input.apiBaseUrl, input.nodeEnv);

	if (baseUrl !== undefined && input.apiStub === true) {
		throw new Error(
			'API_BASE_URL and API_STUB=true are both set. Configure exactly one: ' +
				'a real backend, or the stub.'
		);
	}
	if (baseUrl !== undefined) return { kind: 'remote', baseUrl };
	if (input.apiStub === true) return { kind: 'stub', explicit: true };
	if (input.nodeEnv === 'production') {
		throw new Error(
			'API_BASE_URL is not set. In production the app refuses to serve ' +
				'stub data silently: set API_BASE_URL to the backend API, or set ' +
				'API_STUB=true to explicitly opt in to stub data.'
		);
	}
	return { kind: 'stub', explicit: false };
}
