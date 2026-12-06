import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	maintenanceState,
	observeMaintenance,
	probeMaintenance,
	readMaintenance,
	requiresMaintenanceScreen
} from './maintenance';
import { generatedTranslation } from '../i18n/generated-translations';

const response = (mode: 'technical' | 'functional' | 'open') =>
	new Response(null, {
		status: mode === 'technical' ? 503 : 200,
		headers: {
			'X-SymSvel-Maintenance': mode === 'open' ? 'false' : 'true',
			...(mode === 'open' ? {} : { 'X-SymSvel-Maintenance-Mode': mode })
		}
	});

describe('maintenance state', () => {
	beforeEach(() => maintenanceState.set('unknown'));
	afterEach(() => vi.unstubAllGlobals());

	it('requires explicit state, including on 503', () => {
		expect(readMaintenance(new Response(null, { status: 503 }))).toBe('unknown');
		expect(readMaintenance(response('technical'))).toBe('technical');
		expect(readMaintenance(response('functional'))).toBe('functional');
		expect(
			readMaintenance(new Response(null, { status: 503 }), {
				maintenance: true,
				maintenance_mode: 'technical'
			})
		).toBe('technical');
		expect(readMaintenance(response('open'))).toBe('open');
	});

	it('blocks confirmed maintenance without a known mode, including in BO', async () => {
		const header = new Response(null, {
			headers: { 'X-SymSvel-Maintenance': 'true' }
		});
		expect(readMaintenance(header)).toBe('active');
		expect(readMaintenance(new Response(null), { maintenance: true })).toBe('active');
		expect(requiresMaintenanceScreen('active', true)).toBe(true);
		expect(requiresMaintenanceScreen('functional', true)).toBe(false);
		expect(requiresMaintenanceScreen('functional')).toBe(true);
		observeMaintenance(header);
		observeMaintenance(response('functional'));
		observeMaintenance(response('open'));
		expect(get(maintenanceState)).toBe('active');
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response('functional')));
		await probeMaintenance('https://api.example.test');
		expect(get(maintenanceState)).toBe('functional');
	});

	it('keeps technical state despite ordinary functional or open responses', async () => {
		observeMaintenance(response('technical'));
		observeMaintenance(response('functional'));
		observeMaintenance(response('open'));
		expect(get(maintenanceState)).toBe('technical');
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response('functional')));
		await probeMaintenance('https://api.example.test');
		expect(get(maintenanceState)).toBe('functional');
		expect(fetch).toHaveBeenCalledWith(
			'https://api.example.test/api/health',
			expect.objectContaining({ credentials: 'omit', cache: 'no-store' })
		);
	});

	it('does not release on an unrelated 503 or an old probe', async () => {
		observeMaintenance(response('technical'));
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 503 })));
		await probeMaintenance('https://api.example.test');
		expect(get(maintenanceState)).toBe('technical');
		let finish!: (value: Response) => void;
		vi.stubGlobal(
			'fetch',
			vi.fn().mockReturnValue(
				new Promise<Response>((resolve) => {
					finish = resolve;
				})
			)
		);
		const probe = probeMaintenance('https://api.example.test');
		observeMaintenance(response('technical'));
		finish(response('open'));
		await probe;
		expect(get(maintenanceState)).toBe('technical');
	});

	it('provides local FR and EN translations with EN fallback', () => {
		for (const key of ['title', 'description', 'checking', 'functionalNotice']) {
			const path = 'bo.system.maintenance.' + key;
			expect(generatedTranslation('fr', path)).toBeTruthy();
			expect(generatedTranslation('en', path)).toBeTruthy();
			expect(generatedTranslation('es', path)).toBe(generatedTranslation('en', path));
		}
	});
});
