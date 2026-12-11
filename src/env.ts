import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Environment variables (SvelteKit 3). API_BASE_URL is private and
 * dynamic: read server-side at runtime, never sent to the browser.
 * Unset or empty means the example slice uses its in-repo stub data
 * (see src/lib/server/api/index.ts and .env.example). A set value must
 * be an absolute http(s) URL; anything else fails fast at startup
 * instead of surfacing as a confusing fetch error later.
 */
export const variables = defineEnvVars({
	API_BASE_URL: {
		schema: (value) => {
			if (value === undefined || value === '') return undefined;
			let url: URL;
			try {
				url = new URL(value);
			} catch {
				throw new Error(`API_BASE_URL is not a valid URL: ${value}`);
			}
			if (url.protocol !== 'http:' && url.protocol !== 'https:') {
				throw new Error(`API_BASE_URL must use http or https: ${value}`);
			}
			return value.replace(/\/+$/, '');
		},
		description: 'Base URL of the backend API (server-side only).'
	}
});
