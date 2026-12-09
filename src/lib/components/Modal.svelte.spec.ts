import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { createRawSnippet } from 'svelte';
import { setUiLanguage } from '../api/locales';
import Modal from './Modal.svelte';

const children = createRawSnippet(() => ({ render: () => '<p>Fixture</p>' }));

afterEach(() => setUiLanguage(null));

describe('native modal placement', () => {
	it('opens a right drawer and uses the native French close label', async () => {
		setUiLanguage('fr');
		const onClose = vi.fn();
		render(Modal, { open: true, title: 'Historique', placement: 'right', onClose, children });
		await expect.element(page.getByRole('dialog', { name: 'Historique' })).toBeVisible();
		const dialog = document.querySelector('dialog')!;
		expect(dialog.classList.contains('drawer')).toBe(true);
		await page.getByRole('button', { name: 'Fermer' }).click();
		await expect.poll(() => onClose.mock.calls.length).toBe(1);
	});

	it('preserves the default centered modal and falls back to English', async () => {
		setUiLanguage('de');
		render(Modal, { open: true, title: 'Details', onClose: vi.fn(), children });
		await expect.element(page.getByRole('dialog', { name: 'Details' })).toBeVisible();
		expect(document.querySelector('dialog')?.classList.contains('drawer')).toBe(false);
		await expect.element(page.getByRole('button', { name: 'Close' })).toBeVisible();
	});
});
