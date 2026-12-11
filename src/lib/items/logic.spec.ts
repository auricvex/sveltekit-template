import { describe, expect, it } from 'vitest';
import { hasErrors, statusLabel, summarizeItems, validateItemInput } from './logic.js';
import type { Item } from './types.js';

describe('validateItemInput', () => {
	it('trims and accepts valid input', () => {
		const { input, errors } = validateItemInput({ name: '  Alpha  ', description: ' first ' });
		expect(input).toEqual({ name: 'Alpha', description: 'first' });
		expect(hasErrors(errors)).toBe(false);
	});

	it('requires a name', () => {
		const { errors } = validateItemInput({ name: '   ', description: '' });
		expect(errors.name).toBe('Name is required.');
		expect(hasErrors(errors)).toBe(true);
	});

	it('rejects overlong fields', () => {
		const { errors } = validateItemInput({
			name: 'x'.repeat(81),
			description: 'y'.repeat(281)
		});
		expect(errors.name).toContain('80');
		expect(errors.description).toContain('280');
	});
});

describe('summarizeItems', () => {
	it('counts by status', () => {
		const items: Item[] = [
			{ id: '1', name: 'A', description: '', status: 'active', createdAt: '2026-01-01' },
			{ id: '2', name: 'B', description: '', status: 'archived', createdAt: '2026-01-02' },
			{ id: '3', name: 'C', description: '', status: 'active', createdAt: '2026-01-03' }
		];
		expect(summarizeItems(items)).toEqual({ total: 3, active: 2, archived: 1 });
		expect(summarizeItems([])).toEqual({ total: 0, active: 0, archived: 0 });
	});
});

describe('statusLabel', () => {
	it('labels both statuses', () => {
		expect(statusLabel('active')).toBe('Active');
		expect(statusLabel('archived')).toBe('Archived');
	});
});
