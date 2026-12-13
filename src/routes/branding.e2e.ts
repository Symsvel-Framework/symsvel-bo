import { expect, test } from '@playwright/test';

test('public project branding is loaded from Back', async ({ page }) => {
	await page.route('**/apiopen/project', async (route) => {
		expect(route.request().headers()['authorization']).toBeUndefined();
		await route.fulfill({ json: { data: { name: 'Choralys Démo' } } });
	});
	await page.goto('/login');
	await expect(page).toHaveTitle(/Choralys Démo/);
	await expect(page.locator('header strong')).toHaveText('Choralys Démo');
	await expect(page.locator('.bo-project-logo')).toHaveCount(0);
});

test('unavailable public project branding falls back safely', async ({ page }) => {
	await page.route('**/apiopen/project', (route) => route.fulfill({ status: 503 }));
	await page.goto('/login');
	await expect(page).toHaveTitle(/SymSvel/);
});

test('sign-in keeps project identity and form usable at desktop and mobile widths', async ({
	page
}) => {
	await page.route('**/apiopen/project', (route) =>
		route.fulfill({ json: { data: { name: 'Choralys Démo' } } })
	);
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/login');
	const brand = page.locator('.bo-login-brand');
	const card = page.locator('.auth-card');
	await expect(brand).toContainText('Choralys Démo');
	await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
	const desktopBrand = await brand.boundingBox();
	const desktopCard = await card.boundingBox();
	expect(desktopBrand).not.toBeNull();
	expect(desktopCard).not.toBeNull();
	expect(desktopBrand!.x + desktopBrand!.width).toBeLessThanOrEqual(desktopCard!.x);
	await page.setViewportSize({ width: 390, height: 844 });
	const mobileBrand = await brand.boundingBox();
	const mobileCard = await card.boundingBox();
	expect(mobileBrand).not.toBeNull();
	expect(mobileCard).not.toBeNull();
	expect(mobileBrand!.y + mobileBrand!.height).toBeLessThanOrEqual(mobileCard!.y);
	await expect(page.getByLabel('Adresse e-mail')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Se connecter' })).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
