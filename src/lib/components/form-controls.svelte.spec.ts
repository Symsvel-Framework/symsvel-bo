import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import InputField from './InputField.svelte';
import Dropdown from './Dropdown.svelte';
import '../../app.css';

afterEach(() => {
	delete document.documentElement.dataset.theme;
});

describe('Native control design contract', () => {
	for (const theme of ['light', 'dark'] as const) {
		it(`shares input density and theme surfaces in ${theme}`, async () => {
			document.documentElement.dataset.theme = theme;
			render(InputField, { id: 'fixture-input', label: 'Fixture', value: 'Example' });
			const input = document.querySelector<HTMLInputElement>('#fixture-input')!;
			await expect.element(page.getByRole('textbox', { name: 'Fixture' })).toBeVisible();
			const changed = vi.fn();
			render(Dropdown, {
				value: 'a',
				options: [
					{ value: 'a', label: 'Alpha' },
					{ value: 'b', label: 'Beta' }
				],
				label: 'Fixture selection',
				onChange: changed
			});
			const trigger = document.querySelector<HTMLButtonElement>('.bo-dropdown__trigger')!;
			const background = theme === 'light' ? 'rgb(255, 255, 255)' : 'rgb(36, 36, 36)';
			for (const control of [input, trigger]) {
				const style = getComputedStyle(control);
				expect(style.minHeight).toBe('44px');
				expect(style.borderRadius).toBe('4px');
				expect(style.backgroundColor).toBe(background);
			}
			await page.getByRole('button', { name: 'Fixture selection' }).click();
			await expect.element(page.getByRole('option', { name: 'Alpha' })).toHaveAttribute(
				'aria-selected',
				'true'
			);
			await page.getByRole('option', { name: 'Beta' }).click();
			expect(changed).toHaveBeenCalledExactlyOnceWith('b');
			expect(document.activeElement).toBe(trigger);
		});
	}
});
