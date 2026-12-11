import type { CreateItemInput, Item } from '#lib/items/types.js';
import { ApiError, type ApiClient } from './client.js';
import type { ItemStore } from './stub.js';

/**
 * Example-slice service: the one place that knows the /items endpoints
 * and validates what the API returns. With no client it serves the
 * in-repo stub, so the template works before a backend exists.
 */
export interface ItemsService {
	list(): Promise<Item[]>;
	get(id: string): Promise<Item>;
	create(input: CreateItemInput): Promise<Item>;
}

function isItem(value: unknown): value is Item {
	if (typeof value !== 'object' || value === null) return false;
	const record = value as Record<string, unknown>;
	return (
		typeof record.id === 'string' &&
		typeof record.name === 'string' &&
		typeof record.description === 'string' &&
		(record.status === 'active' || record.status === 'archived') &&
		typeof record.createdAt === 'string'
	);
}

function parseItem(value: unknown): Item {
	if (!isItem(value)) {
		throw new ApiError('invalid_response', 'The API returned an item in an unexpected shape.');
	}
	return value;
}

function parseItems(value: unknown): Item[] {
	if (!Array.isArray(value)) {
		throw new ApiError('invalid_response', 'The API returned a list in an unexpected shape.');
	}
	return value.map(parseItem);
}

export function createItemsService(client: ApiClient | null, store: ItemStore): ItemsService {
	if (client === null) {
		return {
			list: async () => store.list(),
			get: async (id) => {
				const item = store.get(id);
				if (item === undefined) throw new ApiError('http', 'Item not found.', 404);
				return item;
			},
			create: async (input) => store.create(input)
		};
	}
	return {
		list: async () => parseItems(await client.get<unknown>('/items')),
		get: async (id) => parseItem(await client.get<unknown>(`/items/${encodeURIComponent(id)}`)),
		create: async (input) => parseItem(await client.post<unknown>('/items', input))
	};
}
