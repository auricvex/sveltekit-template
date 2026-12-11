import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient } from './client.js';

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'content-type': 'application/json' }
	});
}

describe('createApiClient', () => {
	it('GETs JSON from baseUrl + path and strips a trailing slash', async () => {
		const fetchFn = vi.fn(async () => jsonResponse({ ok: true }));
		const client = createApiClient({ baseUrl: 'https://api.example.com/', fetchFn });
		await expect(client.get('/items')).resolves.toEqual({ ok: true });
		expect(fetchFn).toHaveBeenCalledWith(
			'https://api.example.com/items',
			expect.objectContaining({ method: 'GET' })
		);
	});

	it('POSTs a JSON body', async () => {
		const fetchFn = vi.fn<typeof fetch>(async () => jsonResponse({ id: '1' }, 201));
		const client = createApiClient({ baseUrl: 'https://api.example.com', fetchFn });
		await expect(client.post('/items', { name: 'Alpha' })).resolves.toEqual({ id: '1' });
		const init = fetchFn.mock.calls[0]?.[1];
		expect(init?.method).toBe('POST');
		expect(init?.body).toBe(JSON.stringify({ name: 'Alpha' }));
	});

	it('keeps backend error text internal: generic message, detail for logs', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		try {
			const fetchFn = vi.fn(async () =>
				jsonResponse({ error: { message: 'Item not found.' } }, 404)
			);
			const client = createApiClient({ baseUrl: 'https://api.example.com', fetchFn });
			const failure = await client.get('/items/nope').catch((cause: unknown) => cause);
			expect(failure).toBeInstanceOf(ApiError);
			expect((failure as ApiError).code).toBe('http');
			expect((failure as ApiError).status).toBe(404);
			// The user-facing message must not reflect what the backend said.
			expect((failure as ApiError).message).toBe('The backend API request failed.');
			expect((failure as ApiError).message).not.toContain('Item not found');
			expect((failure as ApiError).detail).toBe('Item not found.');
			expect(log).toHaveBeenCalledWith(expect.stringContaining('Item not found.'));
		} finally {
			log.mockRestore();
		}
	});

	it('maps a timeout to code timeout', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const timeout = new Error('timed out');
		timeout.name = 'TimeoutError';
		const fetchFn = vi.fn(async () => {
			throw timeout;
		});
		const client = createApiClient({ baseUrl: 'https://api.example.com', fetchFn });
		const failure = await client.get('/items').catch((cause: unknown) => cause);
		expect((failure as ApiError).code).toBe('timeout');
	});

	it('maps a network failure to code network', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const fetchFn = vi.fn(async () => {
			throw new TypeError('fetch failed');
		});
		const client = createApiClient({ baseUrl: 'https://api.example.com', fetchFn });
		const failure = await client.get('/items').catch((cause: unknown) => cause);
		expect((failure as ApiError).code).toBe('network');
	});

	it('rejects a non-JSON success response as invalid_response', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const fetchFn = vi.fn(async () => new Response('<html>nope</html>', { status: 200 }));
		const client = createApiClient({ baseUrl: 'https://api.example.com', fetchFn });
		const failure = await client.get('/items').catch((cause: unknown) => cause);
		expect((failure as ApiError).code).toBe('invalid_response');
	});
});
