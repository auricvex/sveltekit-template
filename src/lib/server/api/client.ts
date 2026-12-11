/**
 * Typed JSON API client — the boundary between this app and its backend.
 * Pages never call fetch directly; they go through a service built on
 * this client (see items.ts), so base URL, timeouts, and error shape
 * live in exactly one place.
 */

export type ApiErrorCode = 'http' | 'network' | 'timeout' | 'invalid_response';

/** Structured error for every failure mode of the API client. */
export class ApiError extends Error {
	readonly code: ApiErrorCode;
	/** HTTP status, present when code is 'http'. */
	readonly status: number | undefined;

	constructor(code: ApiErrorCode, message: string, status?: number) {
		super(message);
		this.name = 'ApiError';
		this.code = code;
		this.status = status;
	}
}

export interface ApiClientOptions {
	baseUrl: string;
	/** Injectable for tests; defaults to the global fetch. */
	fetchFn?: typeof fetch;
	/** Per-request timeout in milliseconds. Default 10_000. */
	timeoutMs?: number;
}

export interface ApiClient {
	get<T>(path: string): Promise<T>;
	post<T>(path: string, body: unknown): Promise<T>;
}

function errorMessageFrom(body: unknown, fallback: string): string {
	if (typeof body === 'object' && body !== null) {
		const record = body as Record<string, unknown>;
		const nested = record.error;
		if (typeof nested === 'object' && nested !== null) {
			const message = (nested as Record<string, unknown>).message;
			if (typeof message === 'string' && message !== '') return message;
		}
		if (typeof record.message === 'string' && record.message !== '') return record.message;
	}
	return fallback;
}

export function createApiClient(options: ApiClientOptions): ApiClient {
	const baseUrl = options.baseUrl.replace(/\/+$/, '');
	const fetchFn = options.fetchFn ?? fetch;
	const timeoutMs = options.timeoutMs ?? 10_000;

	async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
		let response: Response;
		try {
			response = await fetchFn(`${baseUrl}${path}`, {
				method,
				headers: {
					accept: 'application/json',
					...(body === undefined ? {} : { 'content-type': 'application/json' })
				},
				body: body === undefined ? undefined : JSON.stringify(body),
				signal: AbortSignal.timeout(timeoutMs)
			});
		} catch (cause) {
			if (cause instanceof Error && cause.name === 'TimeoutError') {
				throw new ApiError('timeout', `Request to ${path} timed out after ${timeoutMs}ms.`);
			}
			throw new ApiError('network', `Request to ${path} failed before a response arrived.`);
		}

		if (response.status === 204) return undefined as T;

		let parsed: unknown;
		try {
			parsed = await response.json();
		} catch {
			if (response.ok) {
				throw new ApiError(
					'invalid_response',
					`Response from ${path} was not valid JSON.`,
					response.status
				);
			}
			throw new ApiError(
				'http',
				`Request to ${path} failed (${response.status}).`,
				response.status
			);
		}

		if (!response.ok) {
			throw new ApiError(
				'http',
				errorMessageFrom(parsed, `Request to ${path} failed (${response.status}).`),
				response.status
			);
		}
		return parsed as T;
	}

	return {
		get: (path) => request('GET', path),
		post: (path, body) => request('POST', path, body)
	};
}
