import { error } from '@sveltejs/kit';
import { ApiError, itemsService } from '#lib/server/api/index.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	try {
		return { item: await itemsService().get(params.id) };
	} catch (cause) {
		if (cause instanceof ApiError && cause.status === 404) {
			error(404, 'Item not found.');
		}
		const message = cause instanceof ApiError ? cause.message : 'The item could not be loaded.';
		error(502, message);
	}
};
