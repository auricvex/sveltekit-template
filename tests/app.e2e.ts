import { expect, test } from '@playwright/test';

test('the shell navigates from overview to items and into a detail page', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
	await expect(page.getByText('Total items')).toBeVisible();

	await page.getByRole('link', { name: 'Items' }).first().click();
	await expect(page).toHaveURL(/\/items$/);
	await expect(page.getByRole('heading', { name: 'Items' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Example item' })).toBeVisible();

	await page.getByRole('link', { name: 'Example item' }).click();
	await expect(page).toHaveURL(/\/items\/example-1$/);
	await expect(page.getByRole('heading', { name: 'Example item' })).toBeVisible();
	await expect(page.getByText('Details')).toBeVisible();
});

test('creating an item adds it to the list, and an empty name is rejected', async ({ page }) => {
	await page.goto('/items');
	await expect(page.getByRole('heading', { name: 'Items' })).toBeVisible();

	// Empty name: server validation answers with a field error.
	await page.getByRole('button', { name: 'Create item' }).click();
	await expect(page.getByText('Name is required.')).toBeVisible();

	const name = `E2E item ${Date.now()}`;
	await page.getByLabel('Name').fill(name);
	await page.getByLabel('Description').fill('Created by the e2e suite.');
	await page.getByRole('button', { name: 'Create item' }).click();
	await expect(page.getByRole('link', { name })).toBeVisible();
});

test('an unknown item renders the 404 page', async ({ page }) => {
	await page.goto('/items/does-not-exist');
	await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('the theme toggle switches to dark mode', async ({ page }) => {
	await page.goto('/');
	const html = page.locator('html');
	const wasDark = await html.evaluate((element) => element.classList.contains('dark'));
	await page.getByRole('button', { name: 'Toggle theme' }).click();
	await expect
		.poll(async () => html.evaluate((element) => element.classList.contains('dark')))
		.toBe(!wasDark);
});

test('stub mode is bannered and security headers are set', async ({ page }) => {
	const response = await page.goto('/');
	await expect(page.getByText(/Stub data mode/)).toBeVisible();
	const headers = response?.headers() ?? {};
	expect(headers['x-content-type-options']).toBe('nosniff');
	expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
	expect(headers['x-frame-options']).toBe('DENY');
	expect(headers['permissions-policy']).toContain('camera=()');
	expect(headers['content-security-policy']).toContain("default-src 'self'");
});

test('the health endpoint answers ok', async ({ request }) => {
	const response = await request.get('/health');
	expect(response.status()).toBe(200);
	await expect(response.json()).resolves.toEqual({ status: 'ok' });
});
