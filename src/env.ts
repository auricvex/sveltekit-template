import { defineEnvVars } from '@sveltejs/kit/env';
import { parseApiStub, validateApiBaseUrl } from './lib/server/api/config.js';

/**
 * Environment variables (SvelteKit 3). Both are private and dynamic:
 * read server-side at runtime, never sent to the browser. Values are
 * validated when the app starts, so a misconfiguration fails fast
 * with a clear error instead of surfacing as a confusing fetch
 * failure later. Validation messages never echo the configured
 * value, which may contain credentials.
 */
export const variables = defineEnvVars({
	API_BASE_URL: {
		schema: (value) => {
			if (value === undefined || value === '') return undefined;
			return validateApiBaseUrl(value, process.env.NODE_ENV);
		},
		description: 'Base URL of the backend API (server-side only).'
	},
	API_STUB: {
		schema: (value) => parseApiStub(value),
		description: 'Set to "true" to explicitly serve in-repo stub data.'
	}
});
