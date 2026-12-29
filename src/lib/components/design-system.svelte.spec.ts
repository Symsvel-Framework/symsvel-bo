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
	}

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
