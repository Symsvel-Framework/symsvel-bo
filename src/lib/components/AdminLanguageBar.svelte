<script lang="ts">
	import { normalizeLanguage, uiLanguage } from '../api/locales';
	import { generatedTranslation } from '../i18n/generated-translations';
	import en from '../translations/system/en';
	import Dropdown from './Dropdown.svelte';
	import { languageFlag } from './dropdown';

	let {
		value,
		languages,
		onChange,
		disabled = false
	}: {
		value: string;
		languages: readonly { iso_code: string; name: string }[];
		onChange: (value: string) => void;
		disabled?: boolean;
	} = $props();

	const locale = $derived(
		$uiLanguage ?? (typeof navigator === 'undefined' ? 'en' : navigator.language)
	);
	const interfaceCode = $derived((normalizeLanguage(locale) ?? 'en').split('-')[0]);
	const t = $derived({
		interfaceLanguage:
			generatedTranslation(locale, 'bo.system.languageBar.interfaceLanguage') ??
			en.languageBar.interfaceLanguage,
		editingIn:
			generatedTranslation(locale, 'bo.system.languageBar.editingIn') ?? en.languageBar.editingIn,
		language:
			generatedTranslation(locale, 'bo.system.languageBar.language') ?? en.languageBar.language
	});
	const options = $derived(
		languages.map((row) => ({
			value: row.iso_code,
			label: row.name,
			code: row.iso_code.toUpperCase(),
			icon: languageFlag(row.iso_code)
		}))
	);
</script>

<section class="language-bar" aria-label={t.language}>
	<div class="language-bar__rows">
		<div class="language-bar__row">
			<span class="language-bar__label">{t.interfaceLanguage}</span>
			<span class="language-bar__value">
				<span aria-hidden="true">{languageFlag(interfaceCode)}</span>
				<strong>{interfaceCode.toUpperCase()}</strong>
			</span>
		</div>
		<div class="language-bar__row">
			<span class="language-bar__label">{t.editingIn}</span>
			<span class="language-bar__value">
				<span aria-hidden="true">{value ? languageFlag(value) : '🌐'}</span>
				<strong>{value ? value.toUpperCase() : '—'}</strong>
			</span>
		</div>
	</div>
	<div class="language-bar__switcher">
		<Dropdown
			{value}
			{options}
			label={t.language}
			{onChange}
			disabled={disabled || options.length === 0}
		/>
	</div>
</section>

<style>
	/* Native language context, using the shared neutral design system. */
	.language-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--bo-space-4-5);
		flex-wrap: wrap;
		padding: var(--bo-space-3-5) var(--bo-space-4-5);
		border: 1px solid var(--bo-border);
		border-radius: var(--bo-radius-surface);
		background: var(--bo-surface);
		color: var(--bo-text);
	}
	.language-bar__rows {
		flex: 1 1 var(--bo-language-row-width);
		min-width: min(100%, var(--bo-language-row-min-width));
		display: grid;
		gap: var(--bo-space-2-5);
	}
	.language-bar__row {
		display: flex;
		align-items: center;
		gap: var(--bo-space-3-5);
		flex-wrap: wrap;
	}
	.language-bar__label {
		min-width: var(--bo-language-label-width);
		font-size: var(--bo-font-size-language-label);
		font-weight: var(--bo-font-weight-heavy);
		color: var(--bo-muted);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}
	.language-bar__value {
		display: inline-flex;
		align-items: center;
		gap: var(--bo-space-2);
		color: var(--bo-text);
	}
	.language-bar__value strong {
		font-size: var(--bo-font-size-language-value);
	}
	.language-bar__switcher {
		width: var(--bo-language-switcher-width);
		min-width: min(100%, var(--bo-language-switcher-width));
	}

	@media (max-width: 780px) {
		.language-bar {
			align-items: stretch;
		}
		.language-bar__rows {
			min-width: 0;
			flex-basis: 100%;
		}
		.language-bar__label {
			min-width: 0;
			width: var(--bo-language-label-mobile-width);
		}
		.language-bar__switcher {
			width: 100%;
		}
	}
</style>
