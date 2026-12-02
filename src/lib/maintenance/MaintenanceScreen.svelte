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
	<section class="maintenance-card" aria-labelledby="maintenance-title">
		<img src={favicon} alt="" width="56" height="56" />
		<strong>{maintenanceBrandName}</strong>
		<h1 id="maintenance-title">{title}</h1>
		<p>{description}</p>
		<p role="status">{checking}</p>
	</section>
</main>

<style>
	.maintenance-screen {
		min-height: 100dvh;
		display: grid;
		place-items: center;
		padding: 24px;
		background: var(--bo-bg, #f3f5f8);
		color: var(--bo-text, #18202b);
	}
	.maintenance-card {
		width: min(100%, 520px);
		padding: clamp(24px, 6vw, 48px);
		text-align: center;
		background: var(--bo-surface, white);
		border: 1px solid var(--bo-border, #e2e7ee);
		border-radius: 16px;
	}
	h1 {
		font-size: clamp(1.6rem, 5vw, 2.4rem);
	}
	p {
		line-height: 1.6;
	}
	img {
		display: block;
		margin: 0 auto 12px;
	}
	[role='status'] {
		color: var(--bo-muted, #667085);
		font-size: 0.9rem;
	}
</style>
