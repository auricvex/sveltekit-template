/**
 * Example-slice types, shared by the server API layer and the pages.
 * Delete src/lib/items together with src/routes/items to remove the
 * example feature (see README).
 */
export type ItemStatus = 'active' | 'archived';

export interface Item {
	id: string;
	name: string;
	description: string;
	status: ItemStatus;
	createdAt: string;
}

export interface CreateItemInput {
	name: string;
	description: string;
}
