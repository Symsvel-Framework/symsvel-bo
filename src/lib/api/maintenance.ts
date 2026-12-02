import { writable, get } from 'svelte/store';

export type MaintenanceState = 'unknown' | 'open' | 'active' | 'functional' | 'technical';
export const maintenanceState = writable<MaintenanceState>('unknown');

/** An explicit true is authoritative even when the maintenance mode is absent. */
export function readMaintenance(response: Response, payload?: unknown): MaintenanceState {
	const active = response.headers.get('X-SymSvel-Maintenance');
	const mode = response.headers.get('X-SymSvel-Maintenance-Mode');
	if (active === 'false') return 'open';
	if (active === 'true') {
		if (mode === 'technical' || mode === 'functional') return mode;
		return 'active';
	}
	if (!payload || typeof payload !== 'object') return 'unknown';
	const data = payload as { maintenance?: unknown; maintenance_mode?: unknown };
	if (data.maintenance === false) return 'open';
	if (data.maintenance === true) {
		if (data.maintenance_mode === 'technical' || data.maintenance_mode === 'functional')
			return data.maintenance_mode;
		return 'active';
	}
	return 'unknown';
}

/** Only an explicitly functional mode allows the BO management exception. */
export function requiresMaintenanceScreen(
	state: MaintenanceState,
	allowFunctional = false
): boolean {
	return (
		state === 'technical' || state === 'active' || (!allowFunctional && state === 'functional')
	);
}

let revision = 0;

/** Active reports from any API are observed; only an explicit fresh health
 * probe can reduce a confirmed maintenance restriction. */
export function observeMaintenance(response: Response, payload?: unknown): void {
	const state = readMaintenance(response, payload);
	if (state === 'unknown') return;
	const current = get(maintenanceState);
	if (requiresMaintenanceScreen(state)) {
		revision++;
		if (current === 'technical' && state !== 'technical') return;
		if (current === 'active' && state === 'functional') return;
		maintenanceState.set(state);
	} else if (state === 'open' && current === 'unknown') {
		maintenanceState.set(state);
	}
}

export async function probeMaintenance(base: string, signal?: AbortSignal): Promise<void> {
	const started = revision;
	try {
		const response = await fetch(base + '/api/health', {
			credentials: 'omit',
			cache: 'no-store',
			signal: signal
				? AbortSignal.any([signal, AbortSignal.timeout(4000)])
				: AbortSignal.timeout(4000),
			headers: { Accept: 'application/json' }
		});
		const payload: unknown = await response.json().catch(() => undefined);
		const state = readMaintenance(response, payload);
		if (signal?.aborted || state === 'unknown') return;
		// A maintenance response observed after this probe started wins.
		if (started !== revision && state !== 'technical') return;
		if (state === 'open' && !response.ok) return;
		if (requiresMaintenanceScreen(state)) revision++;
		if (state === 'active' && get(maintenanceState) === 'technical') return;
		maintenanceState.set(state);
	} catch {
		// Unknown availability does not clear a confirmed maintenance state.
	}
}
