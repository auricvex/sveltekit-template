import type { CreateItemInput, Item } from '#lib/items/types.js';

/**
 * In-repo stub data for the example slice, served only in explicit
 * stub mode (API_STUB=true, or unconfigured outside production).
 * State is
 * per-process and resets on restart — it is a demo stand-in, not a
 * database. Delete with the rest of the example slice.
 */
export interface ItemStore {
	list(): Item[];
	get(id: string): Item | undefined;
	create(input: CreateItemInput): Item;
}

const SEED: Item[] = [
	{
		id: 'example-1',
		name: 'Example item',
		description: 'Seeded by the in-repo stub. Set API_BASE_URL to talk to a real API.',
		status: 'active',
		createdAt: '2026-01-01T00:00:00.000Z'
	},
	{
		id: 'example-2',
		name: 'Archived example',
		description: 'Shows the archived state in the list and summary.',
		status: 'archived',
		createdAt: '2026-01-02T00:00:00.000Z'
	}
];

export function createItemStore(seed: Item[] = SEED): ItemStore {
	const items = [...seed];
	let nextId = seed.length + 1;
	return {
		list: () => [...items],
		get: (id) => items.find((item) => item.id === id),
		create: (input) => {
			const item: Item = {
				id: `example-${nextId++}`,
				name: input.name,
				description: input.description,
				status: 'active',
				createdAt: new Date().toISOString()
			};
			items.unshift(item);
			return item;
		}
	};
}

/** Process-wide stub store shared by requests in stub mode. */
export const stubItems = createItemStore();
