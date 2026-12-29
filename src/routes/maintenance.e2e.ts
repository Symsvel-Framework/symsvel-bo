import { expect, test } from '@playwright/test';

test('technical maintenance is standalone, polls and restores login', async ({ page }) => {
	let active = true;
	await page.route('**/api/health', (route) =>
		route.fulfill({
			status: active ? 503 : 200,
			json: active
				? { maintenance: true, maintenance_mode: 'technical', error: { code: 'maintenance' } }
				: { maintenance: false, data: { status: 'ok' } },
			headers: {
				'X-SymSvel-Maintenance': active ? 'true' : 'false',
				...(active ? { 'X-SymSvel-Maintenance-Mode': 'technical' } : {})
			}
		})
	);
	await page.route('**/apiopen/project', (route) => route.fulfill({ status: 503 }));
	let refreshCalls = 0;
	await page.route('**/apibo/auth/browser/refresh?*', (route) => {
		refreshCalls++;
		return route.fulfill({ status: 401 });
	});
	await page.goto('/dashboard');
	await expect(page).toHaveURL(/\/maintenance\/?$/);
	await expect(page.getByRole('heading', { name: 'Maintenance en cours' })).toBeVisible();
	await expect(page.locator('.maintenance-card')).toHaveCSS('border-radius', '6px');
	await expect(page.locator('.maintenance-card .bo-page-title')).toBeVisible();
	expect(refreshCalls).toBe(0);
	active = false;
	await expect(page).toHaveURL(/\/login$/, { timeout: 15000 });
	await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
});

test('functional mode preserves BO login', async ({ page }) => {
	await page.route('**/api/health', (route) =>
		route.fulfill({
			json: { maintenance: true, data: { status: 'ok' } },
			headers: { 'X-SymSvel-Maintenance': 'true', 'X-SymSvel-Maintenance-Mode': 'functional' }
		})
	);
	await page.goto('/login');
	await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
	await expect(
		page.getByText('La maintenance fonctionnelle est active.', { exact: false })
	).toBeVisible();
	await expect(page).toHaveURL(/\/login$/);
});
