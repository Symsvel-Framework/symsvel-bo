import { afterEach, describe, expect, it } from 'vitest';
import '../../app.css';

let fixture: HTMLElement | undefined;

afterEach(() => {
	fixture?.remove();
	fixture = undefined;
	delete document.documentElement.dataset.theme;
});

function mount(classes: string): HTMLElement {
	fixture = document.createElement('section');
	fixture.className = classes;
	document.body.append(fixture);
	return fixture;
}

describe('Public BO CSS layout contract', () => {
	for (const theme of ['light', 'dark'] as const) {
		it(`composes panel, stack and spacing in ${theme}`, () => {
			document.documentElement.dataset.theme = theme;
			const panel = mount('bo-panel bo-stack bo-u-gap-4 bo-u-p-2 bo-u-px-6');
			const style = getComputedStyle(panel);
			expect(style.display).toBe('flex');
			expect(style.flexDirection).toBe('column');
			expect(style.gap).toBe('16px');
			expect(style.paddingBlockStart).toBe('8px');
			expect(style.paddingInlineStart).toBe('24px');
			expect(style.borderRadius).toBe('6px');
			expect(style.backgroundColor).toBe(
				theme === 'light' ? 'rgb(255, 255, 255)' : 'rgb(25, 25, 25)'
			);
			panel.classList.add('bo-panel-muted');
			expect(getComputedStyle(panel).backgroundColor).toBe(
				theme === 'light' ? 'rgb(250, 250, 248)' : 'rgb(34, 34, 34)'
			);
			panel.style.setProperty('--bo-space-4', '28px');
			expect(getComputedStyle(panel).gap).toBe('28px');
		});

		it(`keeps legacy panels compatible without overriding opt-in controls in ${theme}`, () => {
			document.documentElement.dataset.theme = theme;
			const host = mount('bo-content');
			host.innerHTML = `
				<style>.legacy-demo { background-color: white; color: black; }</style>
				<section class="panel legacy-demo">
					<form class="bo-form">
						<label class="bo-label"><input class="bo-control" /></label>
						<textarea class="bo-control" disabled></textarea>
						<input type="checkbox" class="bo-control" />
					</form>
				</section>
				<section class="panel bo-panel bo-panel-muted"></section>
			`;
			const legacy = host.querySelector<HTMLElement>('.legacy-demo')!;
			const panel = host.querySelector<HTMLElement>('.bo-panel')!;
			const form = host.querySelector<HTMLFormElement>('form')!;
			const input = host.querySelector<HTMLInputElement>('input')!;
			const textarea = host.querySelector<HTMLTextAreaElement>('textarea')!;
			const checkbox = host.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
			expect(getComputedStyle(legacy).backgroundColor).toBe(
				theme === 'light' ? 'rgb(255, 255, 255)' : 'rgb(25, 25, 25)'
			);
			expect(getComputedStyle(panel).backgroundColor).toBe(
				theme === 'light' ? 'rgb(250, 250, 248)' : 'rgb(34, 34, 34)'
			);
			expect(getComputedStyle(form).display).toBe('grid');
			expect(getComputedStyle(input).minHeight).toBe('44px');
			expect(getComputedStyle(input).borderRadius).toBe('4px');
			expect(getComputedStyle(input).borderTopColor).toBe(
				theme === 'light' ? 'rgb(133, 133, 129)' : 'rgb(128, 128, 128)'
			);
			expect(getComputedStyle(textarea).cursor).toBe('not-allowed');
			expect(getComputedStyle(checkbox).minHeight).not.toBe('44px');
			host.style.setProperty('--bo-input-border', 'rgb(1, 2, 3)');
			expect(getComputedStyle(input).borderTopColor).toBe('rgb(1, 2, 3)');
		});
	}

	it('composes page widths, hierarchy and responsive overrides without affecting the host shell', () => {
		const host = mount('bo-content');
		host.style.width = '280px';
		host.innerHTML = `
			<section class="bo-page">
				<header class="bo-page-heading">
					<h1 class="bo-page-title">Title</h1>
					<p class="bo-page-description">Description</p>
				</header>
				<h2 class="bo-section-title">Section</h2>
			</section>
		`;
		const page = host.querySelector<HTMLElement>('.bo-page')!;
		const title = host.querySelector<HTMLElement>('.bo-page-title')!;
		const heading = host.querySelector<HTMLElement>('.bo-page-heading')!;
		expect(getComputedStyle(page).maxWidth).toBe('1200px');
		expect(page.scrollWidth).toBeLessThanOrEqual(host.clientWidth);
		expect(getComputedStyle(heading).gap).toBe('8px');
		expect(getComputedStyle(title).marginBlockStart).toBe('0px');
		page.classList.add('bo-page-wide');
		expect(getComputedStyle(page).maxWidth).toBe('1440px');
		page.classList.replace('bo-page-wide', 'bo-page-full');
		expect(getComputedStyle(page).maxWidth).toBe('none');
		page.classList.remove('bo-page-full');
		page.style.setProperty('--bo-page-max-width', '160px');
		page.style.setProperty('--bo-page-title-size', '30px');
		expect(getComputedStyle(page).maxWidth).toBe('160px');
		expect(getComputedStyle(title).fontSize).toBe('30px');
		expect(getComputedStyle(host).maxWidth).toBe('1500px');
	});

	it('wraps horizontal clusters and adapts grids to narrow containers', () => {
		const cluster = mount('bo-cluster bo-u-between');
		const style = getComputedStyle(cluster);
		expect(style.display).toBe('flex');
		expect(style.flexWrap).toBe('wrap');
		expect(style.justifyContent).toBe('space-between');

		cluster.className = 'bo-grid';
		cluster.style.width = '200px';
		cluster.append(document.createElement('div'), document.createElement('div'));
		expect(getComputedStyle(cluster).gridTemplateColumns).toBe('200px');
		expect(cluster.scrollWidth).toBeLessThanOrEqual(cluster.clientWidth);
	});
});
