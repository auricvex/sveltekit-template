import { fail } from '@sveltejs/kit';
import { hasErrors, validateItemInput, type ItemInputErrors } from '#lib/items/logic.js';
import { itemsService, logApiFailure } from '#lib/server/api/index.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	// Streamed, not awaited: the page renders its skeleton while the
	// list is in flight and its error state if the promise rejects.
	return { items: itemsService().list() };
};

export const actions: Actions = {
	create: async ({ request }) => {
		const formData = await request.formData();
		const { input, errors } = validateItemInput({
			name: String(formData.get('name') ?? ''),
			description: String(formData.get('description') ?? '')
		});
		if (hasErrors(errors)) {
			return fail(400, { errors, values: input, createError: null, createdName: null });
		}
		try {
			const created = await itemsService().create(input);
			return {
				errors: {} as ItemInputErrors,
				values: { name: '', description: '' },
				createError: null,
				createdName: created.name
			};
		} catch (cause) {
			logApiFailure('Creating an item failed', cause);
			return fail(502, {
				errors: {} as ItemInputErrors,
				values: input,
				createError: 'The item could not be created. Please try again.',
				createdName: null
			});
		}
	}
};
