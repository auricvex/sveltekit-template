import type { CreateItemInput, Item, ItemStatus } from './types.js';

export const ITEM_NAME_MAX = 80;
export const ITEM_DESCRIPTION_MAX = 280;

export interface ItemInputErrors {
	name?: string;
	description?: string;
}

/** Validate raw form input. Returns the cleaned input or field errors. */
export function validateItemInput(raw: { name: string; description: string }): {
	input: CreateItemInput;
	errors: ItemInputErrors;
} {
	const input: CreateItemInput = {
		name: raw.name.trim(),
		description: raw.description.trim()
	};
	const errors: ItemInputErrors = {};
	if (input.name === '') {
		errors.name = 'Name is required.';
	} else if (input.name.length > ITEM_NAME_MAX) {
		errors.name = `Name must be ${ITEM_NAME_MAX} characters or fewer.`;
	}
	if (input.description.length > ITEM_DESCRIPTION_MAX) {
		errors.description = `Description must be ${ITEM_DESCRIPTION_MAX} characters or fewer.`;
	}
	return { input, errors };
}

export function hasErrors(errors: ItemInputErrors): boolean {
	return errors.name !== undefined || errors.description !== undefined;
}

export function statusLabel(status: ItemStatus): string {
	return status === 'active' ? 'Active' : 'Archived';
}

export interface ItemSummary {
	total: number;
	active: number;
	archived: number;
}

export function summarizeItems(items: Item[]): ItemSummary {
	return {
		total: items.length,
		active: items.filter((item) => item.status === 'active').length,
		archived: items.filter((item) => item.status === 'archived').length
	};
}
