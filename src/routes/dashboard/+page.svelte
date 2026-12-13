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

<section class="welcome">
	<h1>{t.dashboard}</h1>
	<p>{t.session}</p>
	<section aria-label={t.modules} class="modules">
		<h2>{t.modules}</h2>
		<p>{t.detected}: {shell.detectedModules}</p>
		{#if shell.modulesPending}
			<p role="status">{t.loading}</p>
		{:else if modules.length === 0}
			<p role="status">{shell.detectedModules === 0 ? t.missingBuild : t.unavailable}</p>
		{:else}
			<div class="module-cards">
				{#each modules as module (module.path)}
					<a href={resolve(module.path.slice(1) as Path)} class="module-card">
						{module.label[language]}
					</a>
				{/each}
			</div>
		{/if}
	</section>
</section>

<style>
	.welcome {
		min-height: 0;
		display: block;
		text-align: left;
	}
	.welcome h1 {
		font-size: clamp(1.75rem, 4vw, 3rem);
		letter-spacing: -0.045em;
		line-height: 1.2;
	}
	.modules {
		margin: 32px 0 0;
		width: 100%;
		text-align: left;
	}
	.modules h2 {
		font-size: 1.15rem;
	}
	.module-cards {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
		gap: 14px;
	}
	.module-card {
		display: block;
		border: 1px solid var(--bo-border);
		background: var(--bo-surface);
		padding: 20px;
		border-radius: var(--bo-radius-surface);
		font-weight: 700;
		text-decoration: none;
		color: var(--bo-text);
	}
	.module-card:hover,
	.module-card:focus-visible {
		border-color: var(--bo-primary);
		background: var(--bo-surface-muted);
	}
</style>
