import { summarizeItems } from '#lib/items/logic.js';
import { ApiError, itemsService } from '#lib/server/api/index.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	try {
		const items = await itemsService().list();
		return { summary: summarizeItems(items), recent: items.slice(0, 5), loadError: null };
	} catch (cause) {
		const message =
			cause instanceof ApiError ? cause.message : 'The items API could not be reached.';
		return { summary: null, recent: [], loadError: message };
	}
};
