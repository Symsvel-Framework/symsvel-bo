import { createRawSnippet } from 'svelte';
import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Button from './Button.svelte';
import '../../app.css';

const children = createRawSnippet(() => ({ render: () => 'Enregistrer' }));

describe('BO Button submission contract', () => {
	it('never submits an enclosing form implicitly', async () => {
		render(Button, { children });
		await expect
			.element(page.getByRole('button', { name: 'Enregistrer' }))
			.toHaveAttribute('type', 'button');
	});

	it('keeps explicit form submission available', async () => {
		render(Button, { children, type: 'submit' });
		await expect
			.element(page.getByRole('button', { name: 'Enregistrer' }))
			.toHaveAttribute('type', 'submit');
	});
});

describe('Semantic BO button variants', () => {
	it('keeps success, danger, warning, active and inactive intents explicit', async () => {
		for (const variant of ['success', 'danger', 'warning', 'active', 'inactive'] as const) {
			const { unmount } = render(Button, { children, variant });
			await expect
				.element(page.getByRole('button', { name: 'Enregistrer' }))
				.toHaveClass('bo-button-' + variant);
			unmount();
		}
	});

	it('keeps the disabled property and loading lock', async () => {
		const { unmount } = render(Button, { children, variant: 'danger', disabled: true });
		await expect.element(page.getByRole('button', { name: 'Enregistrer' })).toBeDisabled();
		unmount();
		render(Button, { children, loading: true, variant: 'success' });
		await expect.element(page.getByRole('button')).toBeDisabled();
	});
});


describe('BO compact button density', () => {
	it('keeps a usable minimum target without shrinking the inherited text', async () => {
		render(Button, { children, variant: 'secondary' });
		await expect.element(page.getByRole('button', { name: 'Enregistrer' })).toBeVisible();
		const button = document.querySelector<HTMLButtonElement>('.bo-button')!;
		const style = getComputedStyle(button);
		expect(parseFloat(style.minHeight)).toBeGreaterThanOrEqual(32);
		expect(parseFloat(style.minWidth)).toBeGreaterThanOrEqual(24);
		expect(parseFloat(style.paddingTop)).toBe(6);
	});
});
