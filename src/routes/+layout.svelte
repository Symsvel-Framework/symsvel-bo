<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { apiBaseUrl } from '../lib/api/client';
	import {
		maintenanceState,
		probeMaintenance,
		requiresMaintenanceScreen
	} from '../lib/api/maintenance';
	import { generatedTranslation } from '../lib/i18n/generated-translations';
	import MaintenanceScreen from '#lib/maintenance/MaintenanceScreen.svelte';
	import { setUiLanguage, uiLanguage } from '../lib/api/locales';
	import { provideProjectBrand } from '../lib/branding';
	import favicon from '#lib/assets/favicon.svg';
	import { installBoTheme } from '../lib/theme/bo-theme';
	import AppShell from '#lib/components/AppShell.svelte';
	import { isPublicBoRoute } from '../lib/bo/public-routes';
	import { page } from '$app/state';
	import '../app.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	const brandName = provideProjectBrand();
	// Auth, activation, recovery and pending 2FA must render without a BO session.
	const publicRoute = $derived(isPublicBoRoute(page.url.pathname));
	let ready = $state(false);
	const maintenanceRoute = $derived(
		page.url.pathname === '/maintenance' || page.url.pathname === '/maintenance/'
	);
	const blocked = $derived(requiresMaintenanceScreen($maintenanceState, true));
	const functionalNotice = $derived(
		generatedTranslation($uiLanguage, 'bo.system.maintenance.functionalNotice') ?? ''
	);
	const waiting = $derived(generatedTranslation($uiLanguage, 'bo.system.wait') ?? '');

	onMount(() => {
		const controller = new AbortController();
		let pending = false;
		const check = async () => {
			if (pending || controller.signal.aborted) return;
			pending = true;
			try {
				await probeMaintenance(apiBaseUrl(), controller.signal);
			} finally {
				pending = false;
				if (!controller.signal.aborted) ready = true;
			}
		};
		void check();
		const interval = window.setInterval(() => {
			if (maintenanceRoute || blocked || $maintenanceState === 'functional') void check();
		}, 5000);
		window.addEventListener('focus', check);
		return () => {
			controller.abort();
			window.clearInterval(interval);
			window.removeEventListener('focus', check);
		};
	});

	$effect(() => {
		if (!ready) return;
		if (blocked && !maintenanceRoute) {
			void goto(resolve('/maintenance'), { replaceState: true });
		} else if (
			maintenanceRoute &&
			($maintenanceState === 'open' || $maintenanceState === 'functional')
		) {
			// A fresh session check determines whether login is necessary.
			void goto(resolve('/dashboard'), { replaceState: true });
		}
	});

	onMount(installBoTheme);
	onMount(() => {
		if ($uiLanguage === null) setUiLanguage(navigator.language);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{$brandName} BO</title>
</svelte:head>

{#if maintenanceRoute}
	{@render children()}
{:else if blocked}
	<MaintenanceScreen />
{:else if !ready}
	<main class="auth-shell"><p role="status">{waiting}</p></main>
{:else}
	{#if $maintenanceState === 'functional'}
		<p class="maintenance-notice" role="status">{functionalNotice}</p>
	{/if}
	{#if publicRoute}
		{@render children()}
	{:else}
		<AppShell>{@render children()}</AppShell>
	{/if}
{/if}

<style>
	.maintenance-notice {
		margin: 0;
		padding: var(--bo-space-3) var(--bo-space-6);
		text-align: center;
		background: var(--bo-surface-muted);
		color: var(--bo-text);
	}
</style>
