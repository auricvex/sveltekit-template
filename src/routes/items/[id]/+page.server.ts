import { error } from '@sveltejs/kit';
import { ApiError, itemsService, logApiFailure } from '#lib/server/api/index.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	try {
		return { item: await itemsService().get(params.id) };
	} catch (cause) {
		if (cause instanceof ApiError && cause.status === 404) {
			error(404, 'Item not found.');
		}
		logApiFailure('Loading an item failed', cause);
		error(502, 'The item could not be loaded. Please try again.');
	}
};
