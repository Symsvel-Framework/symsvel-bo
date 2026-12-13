import { expect, test } from '@playwright/test';

const tokens = {
	access_token: 'a'.repeat(43),
	expires_at: '2099-01-01T00:00:00+00:00',
	token_type: 'Bearer'
};

test('BO login, authenticated dashboard and logout', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	let loginCalls = 0;
	let meCalls = 0;
	let logoutCalls = 0;
	await page.route('**/apibo/auth/browser/login?*', async (route) => {
		loginCalls++;
		expect(route.request().method()).toBe('POST');
		expect(route.request().headers().authorization).toBeUndefined();
		expect(route.request().postDataJSON()).toEqual({
			email: 'admin@example.test',
			password: 'password'
		});
		await route.fulfill({ status: 200, json: tokens });
	});
	await page.route('**/apibo/auth/me?*', async (route) => {
		meCalls++;
		expect(route.request().headers().authorization).toBe('Bearer ' + tokens.access_token);
		await route.fulfill({ status: 200, json: { id: 7, context: 'bo' } });
	});
	await page.route('**/apibo/auth/browser/logout?*', async (route) => {
		logoutCalls++;
		expect(route.request().headers().authorization).toBeUndefined();
		await route.fulfill({ status: 204, body: '' });
	});
	await page.goto('/login');
	await page.getByLabel('Adresse e-mail').fill('admin@example.test');
	await page.getByLabel('Mot de passe').fill('password');
	await page.getByRole('button', { name: 'Se connecter' }).click();
	await expect(page).toHaveURL(/\/dashboard$/);
	await expect(page.getByText('Administrateur #7')).toBeVisible();
	await expect(page.locator('.bo-sidebar')).toHaveCSS('background-color', 'rgb(7, 7, 7)');
	await expect(page.locator('.bo-shell')).toHaveCSS('background-color', 'rgb(244, 244, 242)');
	await expect(page.locator('.bo-nav a[aria-current="page"]')).toHaveCSS(
		'background-color',
		'rgb(255, 255, 255)'
	);
	await expect(page.locator('.bo-nav a[aria-current="page"]')).toHaveCSS(
		'color',
		'rgb(17, 17, 17)'
	);
	await expect(page.locator('.bo-topbar')).toHaveCSS('height', '78px');
	await expect(page.getByRole('heading', { name: 'Tableau de bord' })).toHaveCSS(
		'text-align',
		'left'
	);
	await page.emulateMedia({ colorScheme: 'dark' });
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	await expect(page.locator('.bo-shell')).toHaveCSS('background-color', 'rgb(17, 17, 17)');
	await expect(page.locator('.bo-topbar')).toHaveCSS('background-color', 'rgb(25, 25, 25)');
	await expect(page.getByText('Administrateur #7')).toBeVisible();
	await page.emulateMedia({ colorScheme: 'light' });
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
	const sidebar = page.locator('#bo-sidebar');
	const navigation = page.getByRole('button', { name: 'Navigation principale' });
	await expect(navigation).toBeHidden();
	await page.setViewportSize({ width: 390, height: 844 });
	await expect(sidebar).toBeHidden();
	await expect(navigation).toHaveAttribute('aria-expanded', 'false');
	await navigation.focus();
	await navigation.press('Enter');
	await expect(sidebar).toBeVisible();
	await expect(navigation).toHaveAttribute('aria-expanded', 'true');
	await expect(sidebar.locator('.bo-brand')).toBeFocused();
	await expect(page.locator('.bo-content')).toHaveAttribute('inert', '');
	await page.keyboard.press('Escape');
	await expect(sidebar).toBeHidden();
	await expect(navigation).toBeFocused();
	await expect(page.locator('.bo-content')).not.toHaveAttribute('inert', '');
	await navigation.click();
	await page.setViewportSize({ width: 1280, height: 900 });
	await expect(sidebar).toBeVisible();
	await expect(navigation).toBeHidden();
	await expect(page.locator('.bo-content')).not.toHaveAttribute('inert', '');
	await page.setViewportSize({ width: 390, height: 844 });
	await expect(sidebar).toBeHidden();
	await expect(navigation).toHaveAttribute('aria-expanded', 'false');
	await page.setViewportSize({ width: 1280, height: 900 });
	expect(loginCalls).toBe(1);
	expect(meCalls).toBeGreaterThanOrEqual(2);
	const theme = page.getByRole('button', { name: 'Apparence' });
	await expect(theme).toHaveCSS('min-height', '44px');
	await theme.click();
	const light = page.getByRole('option', { name: 'Clair' });
	const system = page.getByRole('option', { name: 'Système' });
	await expect(light).toBeVisible();
	await expect(system).toHaveCSS('background-color', 'rgb(17, 17, 17)');
	await expect(system).toHaveCSS('color', 'rgb(255, 255, 255)');
	await page.getByRole('option', { name: 'Sombre' }).click();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	expect(await page.evaluate(() => localStorage.getItem('symsvel.bo.theme'))).toBe('dark');
	await theme.click();
	await light.click();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
	expect(await page.evaluate(() => localStorage.getItem('symsvel.bo.theme'))).toBe('light');
	await theme.click();
	await system.click();
	expect(await page.evaluate(() => localStorage.getItem('symsvel.bo.theme'))).toBeNull();
	await page.getByRole('button', { name: 'Menu administrateur' }).click();
	await page.getByRole('button', { name: 'Déconnexion' }).click();
	await expect(page).toHaveURL(/\/login$/);
	expect(logoutCalls).toBe(1);
});

test('invalid credentials keep the BO on the login page', async ({ page }) => {
	await page.route('**/apibo/auth/browser/login?*', async (route) => {
		await route.fulfill({
			status: 401,
			json: { error: { code: 'invalid_credentials', message: 'Invalid credentials.' } }
		});
	});
	await page.goto('/login');
	await page.getByLabel('Adresse e-mail').fill('admin@example.test');
	await page.getByLabel('Mot de passe').fill('wrong');
	await page.getByRole('button', { name: 'Se connecter' }).click();
	await expect(page.getByRole('alert')).toHaveText('Identifiants incorrects.');
	await expect(page).toHaveURL(/\/login$/);
});

test('direct dashboard access without a session redirects to login', async ({ page }) => {
	await page.route('**/apibo/auth/browser/refresh?*', (route) =>
		route.fulfill({ status: 401, json: { error: { code: 'invalid_session' } } })
	);
	await page.goto('/dashboard');
	await expect(page).toHaveURL(/\/login$/);
	await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
});

test('wrong BO context refuses login and does not open the dashboard', async ({ page }) => {
	await page.route('**/apibo/auth/browser/login?*', (route) =>
		route.fulfill({ status: 200, json: tokens })
	);
	await page.route('**/apibo/auth/me?*', (route) =>
		route.fulfill({ status: 200, json: { id: 7, context: 'app' } })
	);
	await page.goto('/login');
	await page.getByLabel('Adresse e-mail').fill('admin@example.test');
	await page.getByLabel('Mot de passe').fill('password');
	await page.getByRole('button', { name: 'Se connecter' }).click();
	await expect(page.getByRole('alert')).toHaveText('Connexion impossible pour le moment.');
	await expect(page).toHaveURL(/\/login$/);
});

test('a browser reload restores the BO session via cookie refresh', async ({ page }) => {
	await page.route('**/apibo/auth/browser/login?*', (route) =>
		route.fulfill({ status: 200, json: tokens })
	);
	await page.route('**/apibo/auth/me?*', (route) =>
		route.fulfill({ status: 200, json: { id: 7, context: 'bo' } })
	);
	let refreshCalls = 0;
	await page.route('**/apibo/auth/browser/refresh?*', async (route) => {
		refreshCalls++;
		expect(route.request().method()).toBe('POST');
		expect(route.request().headers().authorization).toBeUndefined();
		await route.fulfill({ status: 200, json: tokens });
	});
	await page.goto('/login');
	await page.getByLabel('Adresse e-mail').fill('admin@example.test');
	await page.getByLabel('Mot de passe').fill('password');
	await page.getByRole('button', { name: 'Se connecter' }).click();
	await expect(page.getByText('Administrateur #7')).toBeVisible();
	await page.getByRole('button', { name: 'Apparence' }).click();
	await page.getByRole('option', { name: 'Sombre' }).click();
	await page.reload();
	await expect(page).toHaveURL(/\/dashboard$/);
	await expect(page.getByText('Administrateur #7')).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	await expect(page.getByRole('button', { name: 'Apparence' })).toContainText('Sombre');
	expect(refreshCalls).toBeGreaterThanOrEqual(1);
});

test('revoked BO session redirects the dashboard to login', async ({ page }) => {
	let identityCalls = 0;
	await page.route('**/apibo/auth/browser/login?*', (route) =>
		route.fulfill({ status: 200, json: tokens })
	);
	await page.route('**/apibo/auth/me?*', (route) => {
		identityCalls++;
		if (identityCalls === 1) {
			return route.fulfill({ status: 200, json: { id: 7, context: 'bo' } });
		}
		return route.fulfill({
			status: 401,
			json: { error: { code: 'unauthorized', message: 'Authentication required.' } }
		});
	});
	await page.goto('/login');
	await page.getByLabel('Adresse e-mail').fill('admin@example.test');
	await page.getByLabel('Mot de passe').fill('password');
	await page.getByRole('button', { name: 'Se connecter' }).click();
	await expect.poll(() => identityCalls).toBeGreaterThanOrEqual(2);
	await expect(page).toHaveURL(/\/login$/);
	await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
});

test('login requests include interface and translation languages', async ({ page }) => {
	await page.route('**/apibo/auth/browser/login?*', async (route) => {
		const url = new URL(route.request().url());
		expect(url.searchParams.get('ui_lang')).toMatch(/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/);
		expect(url.searchParams.get('translation_lang')).toBe(url.searchParams.get('ui_lang'));
		await route.fulfill({
			status: 401,
			json: { error: { code: 'invalid_credentials', message: 'Invalid credentials.' } }
		});
	});
	await page.goto('/login');
	await page.getByLabel('Adresse e-mail').fill('admin@example.test');
	await page.getByLabel('Mot de passe').fill('wrong');
	await page.getByRole('button', { name: 'Se connecter' }).click();
	await expect(page.getByRole('alert')).toHaveText('Identifiants incorrects.');
});

for (const locale of ['en-GB', 'es-ES']) {
	test.describe(locale, () => {
		test.use({ locale });
		test('standalone BO login uses English fallback', async ({ page }) => {
			await page.goto('/login');
			await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
			await expect(page.getByLabel('Email address')).toBeVisible();
			await page.route('**/apibo/auth/browser/login?*', (route) =>
				route.fulfill({ status: 200, json: tokens })
			);
			await page.route('**/apibo/auth/me?*', (route) =>
				route.fulfill({ status: 200, json: { id: 7, context: 'bo' } })
			);
			await page.setViewportSize({ width: 390, height: 844 });
			await page.getByLabel('Email address').fill('admin@example.test');
			await page.getByLabel('Password').fill('password');
			await page.getByRole('button', { name: 'Sign in' }).click();
			await expect(page).toHaveURL(/\/dashboard$/);
			await expect(page.getByRole('button', { name: 'Main navigation' })).toBeVisible();
			await page.getByRole('button', { name: 'Appearance' }).click();
			await expect(page.getByRole('option', { name: 'System' })).toBeVisible();
			await expect(page.getByRole('option', { name: 'Light' })).toBeVisible();
			await page.getByRole('option', { name: 'Dark' }).click();
			await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
		});
	});
}
