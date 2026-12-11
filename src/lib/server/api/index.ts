import { API_BASE_URL } from '$app/env/private';
import { createApiClient } from './client.js';
import { createItemsService, type ItemsService } from './items.js';
import { stubItems } from './stub.js';

export { ApiError } from './client.js';
export type { ApiClient, ApiErrorCode } from './client.js';
export type { ItemsService } from './items.js';

/**
 * The env-bound example service. When API_BASE_URL is set it talks to
 * that backend; otherwise it serves the in-repo stub so the template
 * runs with no backend at all. Real features follow the same shape:
 * a service factory here, an env var in src/env.ts, pages stay thin.
 */
export function itemsService(): ItemsService {
	const client = API_BASE_URL === undefined ? null : createApiClient({ baseUrl: API_BASE_URL });
	return createItemsService(client, stubItems);
}
