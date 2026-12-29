<script lang="ts">
	import { getProjectBrand } from '../../lib/branding';
	const brandName = getProjectBrand();
	import { resolve } from '$app/paths';
	import type { Path } from '$app/types';
	import { uiLanguage } from '../../lib/api/locales';
	import { getBoShell } from '../../lib/bo/context';
	import { generatedTranslation } from '../../lib/i18n/generated-translations';

	const shell = getBoShell();
	const modules = $derived(shell.modules);
	const language = $derived(
		($uiLanguage ?? 'en').trim().toLowerCase().replace(/_/g, '-').split('-')[0] === 'fr'
			? 'fr'
			: 'en'
	);
	const copy = {
		fr: {
			dashboard: 'Tableau de bord',
			session: 'Session BO vérifiée.',
			modules: 'Modules disponibles',
			detected: 'Modules détectés dans ce build',
			loading: 'Chargement des modules autorisés…',
			missingBuild: 'Aucune navigation modulaire détectée dans ce build BO.',
			unavailable: 'Modules détectés, mais aucun endpoint de lecture autorisé ou disponible.'
		},
		en: {
			dashboard: 'Dashboard',
			session: 'BO session verified.',
			modules: 'Available modules',
			detected: 'Modules detected in this build',
			loading: 'Checking permitted modules…',
			missingBuild: 'No installed module navigation detected in this BO build.',
			unavailable: 'Modules were detected, but no read endpoint was permitted or available.'
		}
	};
	const t = $derived(
		Object.fromEntries(
			Object.entries(copy[language]).map(([key, fallback]) => [
				key,
				generatedTranslation($uiLanguage, `bo.system.dashboard.${key}`) ?? fallback
			])
		) as typeof copy.fr
	);
</script>

<svelte:head><title>{t.dashboard} | {$brandName} BO</title></svelte:head>

<section class="dashboard bo-page bo-stack bo-u-gap-6">
	<header class="bo-page-heading">
		<h1 class="bo-page-title">{t.dashboard}</h1>
		<p class="bo-page-description">{t.session}</p>
	</header>
	<section aria-label={t.modules} class="modules bo-stack bo-u-gap-3">
		<h2 class="bo-section-title">{t.modules}</h2>
		<p class="bo-page-description">{t.detected}: {shell.detectedModules}</p>
		{#if shell.modulesPending}
			<p role="status">{t.loading}</p>
		{:else if modules.length === 0}
			<p role="status">{shell.detectedModules === 0 ? t.missingBuild : t.unavailable}</p>
		{:else}
			<div class="module-cards bo-grid">
				{#each modules as module (module.path)}
					<a href={resolve(module.path.slice(1) as Path)} class="module-card bo-panel bo-u-p-5">
						{module.label[language]}
					</a>
				{/each}
			</div>
		{/if}
	</section>
</section>

<style>
	.dashboard {
		text-align: left;
	}
	.module-cards {
		--bo-grid-min: 220px;
	}
	.module-card {
		display: block;
		font-weight: var(--bo-font-weight-bold);
		text-decoration: none;
	}
	.module-card:hover,
	.module-card:focus-visible {
		border-color: var(--bo-primary);
		background: var(--bo-surface-muted);
	}
</style>
