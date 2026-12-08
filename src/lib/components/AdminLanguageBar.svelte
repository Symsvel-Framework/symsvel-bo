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
	/* HP AdminLanguageBar / LanguageContextBanner: exact layout proportions,
     using SymSvel Design System colors for both themes. */
	.language-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 18px;
		flex-wrap: wrap;
		padding: 14px 18px;
		border: 1px solid var(--bo-border, #d4e0e6);
		border-radius: 18px;
		background: var(--bo-surface, #fff);
		color: var(--bo-text, #182b36);
		box-shadow: var(--bo-shadow, 0 10px 28px rgba(0, 0, 0, 0.14));
	}
	.language-bar__rows {
		flex: 1 1 420px;
		min-width: 280px;
		display: grid;
		gap: 10px;
	}
	.language-bar__row {
		display: flex;
		align-items: center;
		gap: 14px;
		flex-wrap: wrap;
	}
	.language-bar__label {
		min-width: 180px;
		font-size: 13px;
		font-weight: 800;
		color: var(--bo-muted, #667085);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}
	.language-bar__value {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		color: var(--bo-text, #182b36);
	}
	.language-bar__value strong {
		font-size: 15px;
	}
	.language-bar__switcher {
		width: 260px;
		min-width: min(100%, 260px);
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
			width: 170px;
		}
		.language-bar__switcher {
			width: 100%;
		}
	}
</style>
