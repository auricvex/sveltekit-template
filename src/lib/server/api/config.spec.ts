import { describe, expect, it } from 'vitest';
import { parseApiStub, resolveApiMode, validateApiBaseUrl } from './config.js';

describe('validateApiBaseUrl', () => {
	it('normalizes a valid URL by stripping trailing slashes', () => {
		expect(validateApiBaseUrl('https://api.example.com/', 'production')).toBe(
			'https://api.example.com'
		);
		expect(validateApiBaseUrl('https://api.example.com/v1', 'production')).toBe(
			'https://api.example.com/v1'
		);
	});

	it('rejects a malformed URL without echoing the value', () => {
		const secret = 'not a url with a secret-token';
		expect(() => validateApiBaseUrl(secret, 'development')).toThrow(/not a valid URL/);
		try {
			validateApiBaseUrl(secret, 'development');
		} catch (cause) {
			expect((cause as Error).message).not.toContain('secret-token');
		}
	});

	it('rejects non-http(s) protocols without echoing the value', () => {
		expect(() => validateApiBaseUrl('ftp://api.example.com', 'development')).toThrow(
			/must use http or https/
		);
	});

	it('rejects embedded credentials and never leaks them in the error', () => {
		try {
			validateApiBaseUrl('https://user:hunter2@api.example.com', 'production');
			expect.unreachable();
		} catch (cause) {
			const message = (cause as Error).message;
			expect(message).toMatch(/must not contain credentials/);
			expect(message).not.toContain('hunter2');
			expect(message).not.toContain('api.example.com');
		}
	});

	it('rejects plain http in production except for localhost', () => {
		expect(() => validateApiBaseUrl('http://api.example.com', 'production')).toThrow(
			/must use https in production/
		);
		expect(validateApiBaseUrl('http://localhost:8080', 'production')).toBe('http://localhost:8080');
		expect(validateApiBaseUrl('http://127.0.0.1:8080', 'production')).toBe('http://127.0.0.1:8080');
		expect(validateApiBaseUrl('http://api.example.com', 'development')).toBe(
			'http://api.example.com'
		);
	});
});

describe('parseApiStub', () => {
	it('parses true/false/unset and rejects anything else', () => {
		expect(parseApiStub('true')).toBe(true);
		expect(parseApiStub('false')).toBe(false);
		expect(parseApiStub('')).toBe(false);
		expect(parseApiStub(undefined)).toBe(false);
		expect(() => parseApiStub('yes')).toThrow(/must be "true" or "false"/);
	});
});

describe('resolveApiMode', () => {
	it('uses the remote backend when API_BASE_URL is set', () => {
		expect(
			resolveApiMode({
				apiBaseUrl: 'https://api.example.com',
				apiStub: false,
				nodeEnv: 'production'
			})
		).toEqual({ kind: 'remote', baseUrl: 'https://api.example.com' });
	});

	it('serves the stub in production only on explicit opt-in', () => {
		expect(resolveApiMode({ apiBaseUrl: undefined, apiStub: true, nodeEnv: 'production' })).toEqual(
			{ kind: 'stub', explicit: true }
		);
	});

	it('fails fast in production when nothing is configured', () => {
		expect(() =>
			resolveApiMode({ apiBaseUrl: undefined, apiStub: false, nodeEnv: 'production' })
		).toThrow(/refuses to serve stub data silently/);
		expect(() =>
			resolveApiMode({ apiBaseUrl: '', apiStub: undefined, nodeEnv: 'production' })
		).toThrow(/API_BASE_URL is not set/);
	});

	it('defaults to the stub outside production when nothing is configured', () => {
		expect(
			resolveApiMode({ apiBaseUrl: undefined, apiStub: false, nodeEnv: 'development' })
		).toEqual({ kind: 'stub', explicit: false });
	});

	it('rejects configuring both a backend and the stub', () => {
		expect(() =>
			resolveApiMode({
				apiBaseUrl: 'https://api.example.com',
				apiStub: true,
				nodeEnv: 'development'
			})
		).toThrow(/both set/);
	});
});
