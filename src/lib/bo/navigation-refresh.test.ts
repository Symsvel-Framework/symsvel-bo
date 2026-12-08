import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const source = readFileSync(new URL('../components/AppShell.svelte', import.meta.url), 'utf8');
describe('BO conditional navigation refresh', () => {
	it('re-probes installed modules without remounting or navigating', () => {
		expect(source).toContain("addEventListener('symsvel:navigation-changed', refreshNavigation)");
		expect(source).toContain(
			"removeEventListener('symsvel:navigation-changed', refreshNavigation)"
		);
		expect(source).toContain('revision !== navigationRevision');
		expect(source).toContain('availableBoNavigation(declaredBoNavigation()');
	});
});

it('keeps recovery and native probe boundaries independent of configured menus', () => {
	expect(source).toContain("'../modules/menus/AuthenticatedMenuOutlet.svelte'");
	// Recovery now uses the complete probe-filtered native list, not pinned routes.
	expect(source).toContain('label: module.label[language]');
	expect(source).toContain(
		"key: module.action === 'list' ? 'native.' + module.resource : undefined"
	);
	expect(source).toContain('{nativeEntries}');
	expect(source).toContain('{#each modules as module (module.path)}');
	expect(source).not.toContain("new Set(['/settings', '/menus'])");
	expect(source).not.toContain('placement="shell.topbar"');
	expect(source).toContain('{allowedPaths}');
	expect(source).toContain('fallback={nativeModules}');
	expect(source).toContain("$maintenanceState !== 'functional'");
	expect(source).toContain('menuRevision += 1');
});
