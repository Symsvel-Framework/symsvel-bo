import { get } from 'svelte/store';
import { page } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import {
	localizedApiPath,
	setTranslationLanguage,
	setUiLanguage,
	uiLanguage
} from '../api/locales';
import AdminLanguageBar from './AdminLanguageBar.svelte';
import '../../app.css';

const languages = [
	{ iso_code: 'fr', name: 'Français' },
	{ iso_code: 'en', name: 'English' }
];

afterEach(() => {
	setUiLanguage(null);
	setTranslationLanguage(null);
});

describe('AdminLanguageBar', () => {
	it('displays independent interface and translation languages and delegates selection', async () => {
		setUiLanguage('fr');
		setTranslationLanguage('en');
		expect(localizedApiPath('/apibo/example')).toBe(
			'/apibo/example?ui_lang=fr&translation_lang=en'
		);
		const onChange = vi.fn(setTranslationLanguage);
		render(AdminLanguageBar, { value: 'en', languages, onChange });
		const bar = document.querySelector<HTMLElement>('.language-bar')!;
		expect(getComputedStyle(bar).paddingBlockStart).toBe('14px');
		bar.style.setProperty('--bo-space-3-5', '20px');
		expect(getComputedStyle(bar).paddingBlockStart).toBe('20px');
		await expect.element(page.getByText("Langue d'interface", { exact: true })).toBeVisible();
		await expect.element(page.getByText('Éditer en', { exact: true })).toBeVisible();
		await page.getByRole('button', { name: 'Langue de traduction' }).click();
		await page.getByRole('option', { name: /Français/ }).click();
		expect(onChange).toHaveBeenCalledExactlyOnceWith('fr');
		expect(get(uiLanguage)).toBe('fr');
		expect(localizedApiPath('/apibo/example')).toBe(
			'/apibo/example?ui_lang=fr&translation_lang=fr'
		);
	});

	it('preserves the editing lock and falls back to English', async () => {
		setUiLanguage('es');
		const onChange = vi.fn();
		render(AdminLanguageBar, { value: 'fr', languages, onChange, disabled: true });
		await expect.element(page.getByText('Interface language', { exact: true })).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Translation language' })).toBeDisabled();
		expect(onChange).not.toHaveBeenCalled();
	});

	it('disables selection when no language is available', async () => {
		setUiLanguage('en');
		render(AdminLanguageBar, { value: '', languages: [], onChange: vi.fn() });
		await expect.element(page.getByRole('button', { name: 'Translation language' })).toBeDisabled();
	});
});
