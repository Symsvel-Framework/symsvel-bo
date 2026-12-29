import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { createRawSnippet } from 'svelte';
import { setUiLanguage } from '../api/locales';
import Modal from './Modal.svelte';
import '../../app.css';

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
		expect(getComputedStyle(dialog).borderRadius).toBe('0px');
		expect(getComputedStyle(dialog.querySelector('button')!).minHeight).toBe('44px');
		await page.getByRole('button', { name: 'Fermer' }).click();
		await expect.poll(() => onClose.mock.calls.length).toBe(1);
	});

	it('preserves the default centered modal and falls back to English', async () => {
		setUiLanguage('de');
		render(Modal, { open: true, title: 'Details', onClose: vi.fn(), children });
		await expect.element(page.getByRole('dialog', { name: 'Details' })).toBeVisible();
		const dialog = document.querySelector('dialog')!;
		expect(dialog.classList.contains('drawer')).toBe(false);
		expect(getComputedStyle(dialog).borderRadius).toBe('6px');
		const body = dialog.querySelector<HTMLElement>('.bo-modal-body')!;
		expect(getComputedStyle(body).paddingInlineStart).toBe('24px');
		dialog.style.setProperty('--bo-space-6', '30px');
		expect(getComputedStyle(body).paddingInlineStart).toBe('30px');
		await expect.element(page.getByRole('button', { name: 'Close' })).toBeVisible();
	});
});
