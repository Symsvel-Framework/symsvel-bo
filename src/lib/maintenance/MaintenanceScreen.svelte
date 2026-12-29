<script lang="ts">
	import { uiLanguage } from '../api/locales';
	import { generatedTranslation } from '../i18n/generated-translations';
	import { maintenanceBrandName } from './branding';
	import favicon from '#lib/assets/favicon.svg';

	const title = $derived(generatedTranslation($uiLanguage, 'bo.system.maintenance.title') ?? '');
	const description = $derived(
		generatedTranslation($uiLanguage, 'bo.system.maintenance.description') ?? ''
	);
	const checking = $derived(
		generatedTranslation($uiLanguage, 'bo.system.maintenance.checking') ?? ''
	);
</script>

<svelte:head>
	<title>{title} | {maintenanceBrandName}</title>
</svelte:head>

<main class="maintenance-screen">
	<section
		class="maintenance-card bo-panel bo-stack bo-u-gap-3"
		aria-labelledby="maintenance-title"
	>
		<img src={favicon} alt="" width="56" height="56" />
		<strong>{maintenanceBrandName}</strong>
		<h1 class="bo-page-title" id="maintenance-title">{title}</h1>
		<p class="bo-page-description">{description}</p>
		<p role="status">{checking}</p>
	</section>
</main>

<style>
	.maintenance-screen {
		min-height: 100dvh;
		display: grid;
		place-items: center;
		padding: var(--bo-space-6);
		background: var(--bo-bg);
		color: var(--bo-text);
	}
	.maintenance-card {
		width: min(100%, var(--bo-maintenance-card-width));
		padding: clamp(var(--bo-space-6), 6vw, var(--bo-space-12));
		text-align: center;
	}
	img {
		display: block;
		width: var(--bo-maintenance-logo-size);
		height: var(--bo-maintenance-logo-size);
		margin-inline: auto;
	}
	[role='status'] {
		margin: 0;
		color: var(--bo-muted);
		font-size: var(--bo-font-size-account);
	}
</style>
