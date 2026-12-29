import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../../app.css', import.meta.url), 'utf8');

describe('BO Design System cross-version CSS contract', () => {
	it('keeps light and dark semantic surface tokens', () => {
		expect(css).toMatch(/:root\s*\{[^}]*--bo-surface:\s*#ffffff;/);
		expect(css).toMatch(/:root\[data-theme='dark'\]\s*\{[^}]*--bo-surface:\s*#191919;/);
		expect(css).toMatch(
			/@media \(prefers-color-scheme: dark\)\s*\{\s*:root:not\(\[data-theme\]\)\s*\{[^}]*--bo-surface:\s*#191919;/
		);
	});
	it('overrides old scoped white module panels inside authenticated BO', () => {
		expect(css).toMatch(
			/:root \.bo-content \.panel:not\(\.bo-panel\)\s*\{[\s\S]*?background-color:\s*var\(--bo-surface\);/
		);
		expect(css).toMatch(
			/:root \.bo-content \.panel:not\(\.bo-panel\) \.module-group summary\s*\{[\s\S]*?background:\s*var\(--bo-surface-muted\);/
		);
		expect(css).toMatch(
			/:root\s+\.bo-content\s+\.panel:not\(\.bo-panel\)\s+:is\(\s*input:not\(\[type='checkbox'\]\)[^{}]*\):not\(\.bo-control\)\s*\{[^}]*background:\s*var\(--bo-input\);[^}]*border-color:\s*var\(--bo-input-border\);/
		);
	});
	it('never applies the old module panel bridge to public authentication screens', () => {
		expect(css).not.toMatch(/:root \.auth-shell \.panel/);
	});
});

const devGuide = readFileSync(
	new URL('../../../docs/dev/bo-components.md', import.meta.url),
	'utf8'
);
const publishedGuide = readFileSync(
	new URL('../../../docs/guides/06-reference/05-design-system-bo.md', import.meta.url),
	'utf8'
);
const section = (guide: string) =>
	guide.match(/<!-- bo-design-system:start -->[\s\S]*?<!-- bo-design-system:end -->/)?.[0];

describe('Public BO CSS foundation', () => {
	it('documents every public token and utility in both developer references', () => {
		const reference = section(devGuide);
		expect(reference).toBeDefined();
		expect(section(publishedGuide)).toBe(reference);
		const tokens = new Set([...css.matchAll(/(--bo-[a-z0-9-]+):/g)].map((match) => match[1]));
		for (const token of tokens) {
			if (!token.startsWith('--bo-button-')) expect(reference).toContain(`\`${token}\``);
		}
		const utilities = new Set(
			[...css.matchAll(/\.(bo-u-[a-z0-9-]+)\s*\{/g)].map((match) => match[1])
		);
		for (const utility of utilities) expect(reference).toContain(`\`${utility}\``);
		for (const rule of [
			'bo-page',
			'bo-page-wide',
			'bo-page-full',
			'bo-page-heading',
			'bo-page-title',
			'bo-page-description',
			'bo-section-title',
			'bo-stack',
			'bo-cluster',
			'bo-grid',
			'bo-panel',
			'bo-panel-muted',
			'bo-form',
			'bo-label',
			'bo-field-hint',
			'bo-fieldset',
			'bo-control'
		]) {
			expect(css).toContain(`.${rule}`);
			expect(reference).toContain(`\`${rule}\``);
		}
	});

	it('provides defined tokens for every host variable reference', () => {
		const tokens = new Set([...css.matchAll(/(--bo-[a-z0-9-]+):/g)].map((match) => match[1]));
		for (const [, token] of css.matchAll(/var\((--bo-[a-z0-9-]+)/g)) {
			expect(tokens.has(token), token).toBe(true);
		}
	});
});

describe('Native primitive style tokens', () => {
	it('uses defined host tokens rather than component-local color fallbacks', () => {
		const tokens = new Set([...css.matchAll(/(--bo-[a-z0-9-]+):/g)].map((match) => match[1]));
		for (const primitive of [
			'AdminLanguageBar',
			'Dropdown',
			'Modal',
			'RichTextEditor',
			'RichTextSurface'
		]) {
			const source = readFileSync(new URL(`./${primitive}.svelte`, import.meta.url), 'utf8');
			const style = source.match(/<style>([\s\S]*?)<\/style>/)?.[1];
			expect(style, primitive).toBeDefined();
			expect(style).not.toMatch(/#[\da-f]{3,8}\b|rgba?\(/i);
			for (const [, token] of (style ?? '').matchAll(/var\((--bo-[a-z0-9-]+)/g)) {
				expect(tokens.has(token), `${primitive}: ${token}`).toBe(true);
			}
		}
	});
});

describe('Native BO screens', () => {
	it('consumes the host tokens without local color fallbacks', () => {
		const tokens = new Set([...css.matchAll(/(--bo-[a-z0-9-]+):/g)].map((match) => match[1]));
		for (const path of [
			'../../routes/dashboard/+page.svelte',
			'../../routes/+layout.svelte',
			'../maintenance/MaintenanceScreen.svelte',
			'../password/PasswordFeedback.svelte'
		]) {
			const source = readFileSync(new URL(path, import.meta.url), 'utf8');
			const style = source.match(/<style>([\s\S]*?)<\/style>/)?.[1];
			expect(style, path).toBeDefined();
			expect(style).not.toMatch(/#[\da-f]{3,8}\b|rgba?\(/i);
			for (const [, token] of (style ?? '').matchAll(/var\((--bo-[a-z0-9-]+)/g)) {
				expect(tokens.has(token), `${path}: ${token}`).toBe(true);
			}
		}
	});
});
