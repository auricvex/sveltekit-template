import { describe, expect, it } from 'vitest';
import type { ApiClient } from './client.js';
import { createItemsService } from './items.js';
import { createItemStore } from './stub.js';

const ITEM = {
	id: 'a1',
	name: 'Alpha',
	description: 'First',
	status: 'active',
	createdAt: '2026-01-01T00:00:00.000Z'
} as const;

describe('createItemsService with a stub store', () => {
	it('lists, gets, and creates against the stub', async () => {
		const service = createItemsService(null, createItemStore([]));
		await expect(service.list()).resolves.toEqual([]);
		const created = await service.create({ name: 'Alpha', description: 'First' });
		expect(created.status).toBe('active');
		await expect(service.get(created.id)).resolves.toEqual(created);
		await expect(service.list()).resolves.toHaveLength(1);
	});

	it('throws a 404 ApiError for a missing item', async () => {
		const service = createItemsService(null, createItemStore([]));
		await expect(service.get('nope')).rejects.toMatchObject({ code: 'http', status: 404 });
	});
});

describe('createItemsService with an API client', () => {
	it('validates and returns API items', async () => {
		const client: ApiClient = {
			get: async <T>() => [ITEM] as T,
			post: async <T>() => ITEM as T
		};
		const service = createItemsService(client, createItemStore([]));
		await expect(service.list()).resolves.toEqual([ITEM]);
		await expect(service.create({ name: 'Alpha', description: 'First' })).resolves.toEqual(ITEM);
	});

	it('rejects a malformed API payload as invalid_response', async () => {
		const client: ApiClient = {
			get: async <T>() => [{ id: 42 }] as T,
			post: async <T>() => null as T
		};
		const service = createItemsService(client, createItemStore([]));
		await expect(service.list()).rejects.toMatchObject({ code: 'invalid_response' });
	});
});
