import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import adapterNode from '@sveltejs/adapter-node';
import adapterVercel from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';

function selectAdapter() {
	const target = process.env.ADAPTER ?? 'vercel';
	if (target === 'node') return adapterNode();
	if (target === 'vercel') return adapterVercel({ runtime: 'nodejs22.x' });
	throw new Error(`ADAPTER must be "vercel" or "node", got "${target}"`);
}

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// Kit 3 no longer reads svelte.config.js at all: all Kit
			// configuration lives in this sveltekit() call. The adapter
			// is selected by ADAPTER: 'vercel' (default, runtime pinned
			// so the build does not depend on the local Node version)
			// or 'node' (standalone server in build/, used by the
			// Docker release image). Anything else fails loudly here
			// instead of silently building for the wrong target.
			adapter: selectAdapter(),

			// SvelteKit native server tracing: spectro (see
			// src/instrumentation.server.ts) owns the providers these
			// spans flow through and never duplicates them. Keep this
			// in agreement with spectro's `sveltekit.nativeTracing`
			// (default true); turning native tracing off here without
			// setting that option makes spectro warn that expected
			// spans never arrive.
			tracing: { server: true },

			// Content-Security-Policy. SvelteKit adds nonces (dynamic
			// pages) or hashes (prerendered) for the inline scripts and
			// styles it generates, e.g. the theme-mode bootstrap.
			// 'unsafe-inline' stays in style-src: components set inline
			// style attributes (sidebar width, toasts), which CSP treats
			// as inline styles. Loosen directives here, deliberately,
			// when the app embeds third-party content. Browser
			// telemetry needs no loosening: it posts to the same-origin
			// spectro relay (`/__spectro/v1/*`), already covered by
			// `connect-src 'self'`; the OTLP upstream is contacted
			// server-side only.
			csp: {
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					'script-src': ['self'],
					'style-src': ['self', 'unsafe-inline'],
					'img-src': ['self', 'data:'],
					'font-src': ['self'],
					'connect-src': ['self'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self'],
					'frame-ancestors': ['none']
				}
			}
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'client',
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium', headless: true }]
					},
					include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
					exclude: ['src/lib/server/**']
				}
			},

			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
