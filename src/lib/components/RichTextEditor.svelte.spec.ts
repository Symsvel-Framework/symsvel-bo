import { describe, it, expect } from 'vitest';
import {
	sourceToEditor,
	replaceEditorContent,
	editorToSource,
	formatSelection
} from './rich-text-dom';

describe('editorial DOM boundary', () => {
	it('keeps links inert, round-trips the allowed subset and preserves title', () => {
		const root = document.createElement('div');
		expect(
			replaceEditorContent(
				root,
				'<h2>Title</h2><p><a href="https://example.com" title="Link">Link</a></p>'
			)
		).toBe(true);
		expect(root.querySelector('a')?.hasAttribute('href')).toBe(false);
		expect(root.querySelector('a')?.getAttribute('data-editorial-href')).toBe(
			'https://example.com'
		);
		expect(editorToSource(root)).toContain('href="https://example.com"');
		expect(editorToSource(root)).toContain('title="Link"');
	});
	it('refuses active elements, unexpected attributes and unsafe links', () => {
		for (const html of [
			'<img src=x>',
			'<p onclick="alert(1)">Text</p>',
			'<a href="javascript:alert(1)">Bad</a>',
			'<svg></svg>',
			'<a href="https://u:p@example.com">Bad</a>'
		]) {
			expect(sourceToEditor(document, html)).toBeNull();
		}
	});
	it('rejects every forbidden URL character without relying on URL normalization', () => {
		const root = document.createElement('div');
		const link = document.createElement('a');
		root.append(link);
		link.textContent = 'Link';
		for (const code of [...Array.from({ length: 33 }, (_, index) => index), 127, 92]) {
			link.setAttribute(
				'data-editorial-href',
				'https://example.com/a' + String.fromCharCode(code) + 'b'
			);
			expect(editorToSource(root)).toBeNull();
		}
		link.setAttribute('data-editorial-href', 'https://example.com/a%20b');
		expect(editorToSource(root)).toContain('href="https://example.com/a%20b"');
	});
	it('formats a selected inline range without executing a browser command', () => {
		const root = document.createElement('div');
		expect(replaceEditorContent(root, '<p>Hello world</p>')).toBe(true);
		const range = document.createRange();
		range.setStart(root.firstChild!.firstChild!, 0);
		range.setEnd(root.firstChild!.firstChild!, 5);
		expect(formatSelection(root, range, 'strong')).not.toBeNull();
		expect(editorToSource(root)).toBe('<p><strong>Hello</strong> world</p>');
	});
});

import { render } from 'vitest-browser-svelte';
import { vi, afterEach } from 'vitest';
import { page } from 'vitest/browser';
import { setUiLanguage } from '../api/locales';
import { richTextCopy } from './rich-text-copy';
import RichTextEditor from './RichTextEditor.svelte';

afterEach(() => setUiLanguage(null));

describe('native RichTextEditor', () => {
	it('defaults to visual-only and exposes no source controls in French or English fallback', async () => {
		for (const language of ['fr', 'en', 'es']) {
			const screen = render(RichTextEditor, {
				source: '<p>Hello</p>',
				onChange: vi.fn(),
				language
			});
			const copy = richTextCopy(language);
			await expect.element(screen.getByRole('textbox', { name: copy.body })).toBeVisible();
			expect(screen.getByRole('button', { name: copy.source }).query()).toBeNull();
			expect(screen.container.querySelector('textarea')).toBeNull();
			screen.unmount();
		}
	});
	it('returns to visual mode immediately when permission is withdrawn', async () => {
		const screen = render(RichTextEditor, {
			source: '<p>Hello</p>',
			onChange: vi.fn(),
			language: 'en',
			allowSource: true
		});
		await screen.getByRole('button', { name: 'HTML source' }).click();
		await expect
			.element(screen.getByRole('textbox', { name: 'HTML content' }))
			.toHaveValue('<p>Hello</p>');
		await screen.rerender({ allowSource: false });
		await expect.element(screen.getByRole('textbox', { name: 'HTML content' })).toBeVisible();
		expect(screen.getByRole('button', { name: 'HTML source' }).query()).toBeNull();
		expect(screen.container.querySelector('textarea')).toBeNull();
	});
	it('switches modes without invoking a module or backend and emits source edits', async () => {
		setUiLanguage('fr');
		const onChange = vi.fn();
		render(RichTextEditor, { source: '<p>Bonjour</p>', onChange, allowSource: true });
		await expect.element(page.getByRole('textbox', { name: 'Contenu HTML' })).toBeVisible();
		await page.getByRole('button', { name: 'Source HTML' }).click();
		await expect
			.element(page.getByRole('textbox', { name: 'Contenu HTML' }))
			.toHaveValue('<p>Bonjour</p>');
		await page.getByRole('textbox', { name: 'Contenu HTML' }).fill('<p>Révision</p>');
		expect(onChange).toHaveBeenLastCalledWith('<p>Révision</p>');
	});
	it('keeps unsupported HTML inert and permits read-only source inspection', async () => {
		setUiLanguage('es');
		const onChange = vi.fn();
		render(RichTextEditor, { source: '<img src=x>', onChange, disabled: true, allowSource: true });
		await expect.element(page.getByText('This content requires source mode.')).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Bold' })).toBeDisabled();
		await page.getByRole('button', { name: 'HTML source' }).click();
		await expect.element(page.getByRole('textbox', { name: 'HTML content' })).toBeDisabled();
		await expect
			.element(page.getByRole('textbox', { name: 'HTML content' }))
			.toHaveValue('<img src=x>');
		expect(onChange).not.toHaveBeenCalled();
	});
	it('supplies every editor label in French and English with English fallback', () => {
		const fr = richTextCopy('fr'),
			en = richTextCopy('en');
		expect(Object.keys(fr)).toEqual(Object.keys(en));
		expect(Object.values(fr).every(Boolean)).toBe(true);
		expect(Object.values(en).every(Boolean)).toBe(true);
		expect(richTextCopy('es')).toEqual(en);
	});
});
