import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ItemTable from './item-table.svelte';
import type { Item } from './types.js';

const items: Item[] = [
	{
		id: 'example-1',
		name: 'Example item',
		description: 'Seeded by the stub.',
		status: 'active',
		createdAt: '2026-01-01T00:00:00.000Z'
	},
	{
		id: 'example-2',
		name: 'Archived example',
		description: '',
		status: 'archived',
		createdAt: '2026-01-02T00:00:00.000Z'
	}
];

describe('ItemTable', () => {
	it('renders items with status badges and detail links', async () => {
		const result = await render(ItemTable, { items });
		await expect.element(result.getByRole('link', { name: 'Example item' })).toBeVisible();
		const text = result.container.textContent ?? '';
		expect(text).toContain('Active');
		expect(text).toContain('Archived');
		expect(text).toContain('Seeded by the stub.');
	});

	it('renders the empty state with no items', async () => {
		const result = await render(ItemTable, { items: [] });
		await expect.element(result.getByText('No items yet')).toBeVisible();
	});
});
