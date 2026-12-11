/**
 * Typed JSON API client — the boundary between this app and its backend.
 * Pages never call fetch directly; they go through a service built on
 * this client, so base URL, timeouts, and error shape live in exactly
 * one place.
 *
 * Error messages on ApiError are generic and safe to show users.
 * Anything the backend itself said is kept in ApiError.detail and
 * logged server-side; it is never reflected to the browser, where it
 * could leak internals or carry attacker-controlled text.
 */

export type ApiErrorCode = 'http' | 'network' | 'timeout' | 'invalid_response';

/** Structured error for every failure mode of the API client. */
export class ApiError extends Error {
	readonly code: ApiErrorCode;
	/** HTTP status, present when code is 'http'. */
	readonly status: number | undefined;
	/**
	 * Backend-provided error detail, for server-side logs only.
	 * Never render this to users.
	 */
	readonly detail: string | undefined;

	constructor(code: ApiErrorCode, message: string, status?: number, detail?: string) {
		super(message);
		this.name = 'ApiError';
		this.code = code;
		this.status = status;
		this.detail = detail;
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

/** Extract the backend's own error text, for logs only. */
function backendDetailFrom(body: unknown): string | undefined {
	if (typeof body === 'object' && body !== null) {
		const record = body as Record<string, unknown>;
		const nested = record.error;
		if (typeof nested === 'object' && nested !== null) {
			const message = (nested as Record<string, unknown>).message;
			if (typeof message === 'string' && message !== '') return message;
		}
		if (typeof record.message === 'string' && record.message !== '') return record.message;
	}
	return undefined;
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
				console.error(`Backend API request timed out: ${method} ${path} after ${timeoutMs}ms.`);
				throw new ApiError('timeout', 'The backend API request timed out.');
			}
			console.error(`Backend API request failed before a response arrived: ${method} ${path}.`);
			throw new ApiError('network', 'The backend API could not be reached.');
		}

		if (response.status === 204) return undefined as T;

		let parsed: unknown;
		try {
			parsed = await response.json();
		} catch {
			if (response.ok) {
				console.error(`Backend API returned non-JSON: ${method} ${path} (${response.status}).`);
				throw new ApiError(
					'invalid_response',
					'The backend API returned an unexpected response.',
					response.status
				);
			}
			console.error(`Backend API request failed: ${method} ${path} (${response.status}).`);
			throw new ApiError('http', 'The backend API request failed.', response.status);
		}

		if (!response.ok) {
			const detail = backendDetailFrom(parsed);
			console.error(
				`Backend API request failed: ${method} ${path} (${response.status}).` +
					(detail ? ` Backend said: ${detail}` : '')
			);
			throw new ApiError('http', 'The backend API request failed.', response.status, detail);
		}
		return parsed as T;
	}

	return {
		get: (path) => request('GET', path),
		post: (path, body) => request('POST', path, body)
	};
}
