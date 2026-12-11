import { summarizeItems } from '#lib/items/logic.js';
import { itemsService, logApiFailure } from '#lib/server/api/index.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	try {
		const items = await itemsService().list();
		return { summary: summarizeItems(items), recent: items.slice(0, 5), loadError: null };
	} catch (cause) {
		logApiFailure('Loading the overview summary failed', cause);
		return {
			summary: null,
			recent: [],
			loadError: 'The items API could not be reached. Please try again.'
		};
	}
};
