import { defineConfig } from '@playwright/test';

const APP_PORT = 4173;

export default defineConfig({
	webServer: {
		// Build and preview the real app; e2e never talks to a live API
		// (the example slice falls back to its in-repo stub data when
		// API_BASE_URL is unset).
		command: `bun run build && bun run preview --port ${APP_PORT} --strictPort`,
		port: APP_PORT,
		reuseExistingServer: !process.env.CI
	},
	use: { baseURL: `http://localhost:${APP_PORT}` },
	testMatch: '**/*.e2e.{ts,js}',
	// A stray `.only` must not silently amputate the suite in CI.
	forbidOnly: !!process.env.CI
});
