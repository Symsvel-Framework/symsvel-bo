import { describe, it, expect } from 'vitest';
import {
	sourceToEditor,
	replaceEditorContent,
	editorToSource,
	formatSelection
} from './rich-text-dom';

describe('editorial DOM boundary', () => {
	it('round-trips the server presentation vocabulary even with advanced commands hidden', () => {
		const root = document.createElement('div');
		const html =
			'<p class="editorial-lead"><span style="color: #123abc; background-color: #ffeeaa" class="editorial-accent">Text</span></p>';
		expect(replaceEditorContent(root, html)).toBe(true);
		expect(editorToSource(root)).toBe(html);
		for (const input of [
			'<span style="color: red">X</span>',
			'<span style="color:#123456; position:fixed">X</span>',
			'<span style="background-color:url(https://example.test/x)">X</span>',
			'<span style="color:#123456!important">X</span>',
			'<p style="color:#123456">X</p>',
			'<span class="editorial-lead bo-shell">X</span>'
		])
			expect(sourceToEditor(document, input)).toBeNull();
	});
	it('applies safe colors and classes to a selected text range', () => {
		const root = document.createElement('div');
		expect(replaceEditorContent(root, '<p>Hello world</p>')).toBe(true);
		const range = document.createRange();
		range.setStart(root.firstChild!.firstChild!, 0);
		range.setEnd(root.firstChild!.firstChild!, 5);
		expect(
			formatSelection(root, range, 'span', { property: 'color', value: '#123ABC' })
		).not.toBeNull();
		expect(editorToSource(root)).toBe('<p><span style="color: #123abc">Hello</span> world</p>');
		expect(
			formatSelection(root, range, 'span', { property: 'class', value: 'bo-shell' })
		).toBeNull();
		expect(
			formatSelection(root, range, 'span', { property: 'class', value: 'editorial-accent' })
		).not.toBeNull();
		expect(editorToSource(root)).toContain('class="editorial-accent"');
	});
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
	it('allows vertical resizing of the visual editor without modifying the source', async () => {
		const onChange = vi.fn();
		const screen = render(RichTextEditor, {
			source: '<p>Hello</p>',
			onChange,
			language: 'en'
		});
		const box = screen.getByRole('textbox', { name: 'HTML content' });
		await expect.element(box).toBeVisible();
		const root = box.element() as HTMLElement;
		expect(getComputedStyle(root).resize).toBe('vertical');
		expect(getComputedStyle(root).overflowY).toBe('auto');
		root.style.height = '600px';
		expect(root.getBoundingClientRect().height).toBe(600);
		expect(root.textContent).toBe('Hello');
		expect(onChange).not.toHaveBeenCalled();
	});
	it('defaults to a compact toolbar without advanced color or style commands', async () => {
		const screen = render(RichTextEditor, {
			source: '<p>Hello</p>',
			onChange: vi.fn(),
			language: 'en'
		});
		await expect.element(screen.getByRole('button', { name: 'Bold', exact: true })).toBeVisible();
		expect(
			screen.getByRole('button', { name: 'Bold', exact: true }).element().textContent?.trim()
		).toBe('B');
		expect(screen.getByLabelText('Text color', { exact: true }).query()).toBeNull();
		expect(screen.getByRole('combobox', { name: 'Text style' }).query()).toBeNull();
	});
	it('enables only configured commands and translates project styles with EN fallback', async () => {
		const screen = render(RichTextEditor, {
			source: '<p>Hello</p>',
			onChange: vi.fn(),
			language: 'es',
			configuration: {
				formats: ['strong'],
				textColor: true,
				backgroundColor: true,
				styles: [
					{ className: 'editorial-lead', label: { fr: 'Chapeau', en: 'Lead' } },
					{ className: 'bo-shell', label: { fr: 'Interdit', en: 'Forbidden' } }
				]
			}
		});
		await expect.element(screen.getByLabelText('Text color', { exact: true })).toBeVisible();
		await expect.element(screen.getByLabelText('Background color', { exact: true })).toBeVisible();
		await expect.element(screen.getByRole('combobox', { name: 'Text style' })).toBeVisible();
		expect(screen.getByRole('option', { name: 'Lead' }).element()).toBeTruthy();
		expect(screen.getByRole('option', { name: 'Forbidden' }).query()).toBeNull();
		expect(screen.getByRole('button', { name: 'Italic', exact: true }).query()).toBeNull();
		expect(screen.getByRole('button', { name: 'HTML source' }).query()).toBeNull();
		await screen.rerender({ language: 'fr' });
		expect(screen.getByRole('option', { name: 'Chapeau' }).element()).toBeTruthy();
	});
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
