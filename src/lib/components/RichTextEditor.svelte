<script lang="ts">
	import { uiLanguage } from '../api/locales';
	import Button from './Button.svelte';
	import RichTextSurface from './RichTextSurface.svelte';
	import { richTextCopy } from './rich-text-copy';
	import {
		projectEditorConfig,
		resolveEditorConfig,
		editorialStyleLabel,
		type RichTextEditorConfig
	} from './rich-text-config';

	const uid = $props.id();
	let {
		source,
		onChange,
		disabled = false,
		allowSource = false,
		configuration = projectEditorConfig,
		label,
		editorId,
		language,
		onFocus = () => {}
	}: {
		source: string;
		onChange: (value: string) => void;
		disabled?: boolean;
		allowSource?: boolean;
		configuration?: RichTextEditorConfig;
		label?: string;
		editorId?: string;
		language?: string | null;
		onFocus?: () => void;
	} = $props();
	let sourceMode = $state(false);
	const visual = $derived(!allowSource || !sourceMode);
	$effect(() => {
		if (!allowSource) sourceMode = false;
	});
	let editor = $state<ReturnType<typeof RichTextSurface>>();
	const locale = $derived(language ?? $uiLanguage);
	const t = $derived(richTextCopy(locale));
	const id = $derived(editorId ?? uid + '-html');
	const config = $derived(resolveEditorConfig(configuration));
	let textColor = $state('#000000');
	let backgroundColor = $state('#ffff00');
</script>

<div class="rich-text">
	{#if allowSource}
		<div class="actions">
			<Button
				variant={visual ? 'primary' : 'secondary'}
				aria-pressed={visual}
				onclick={() => (sourceMode = false)}
			>
				{t.visual}
			</Button>
			<Button
				variant={!visual ? 'primary' : 'secondary'}
				aria-pressed={!visual}
				onclick={() => (sourceMode = true)}
			>
				{t.source}
			</Button>
		</div>
	{/if}
	{#if visual}
		<div class="actions toolbar" role="group" aria-label={t.toolbar}>
			{#each config.formats as [tag, key, symbol] (tag)}
				<Button
					variant="secondary"
					class={'format-button format-' + tag}
					{disabled}
					aria-label={t[key]}
					title={t[key]}
					onmousedown={(event) => event.preventDefault()}
					onclick={() => editor?.format(tag)}
				>
					<span aria-hidden="true">{symbol}</span>
				</Button>
			{/each}
			{#if config.textColor}
				<div class="color-control">
					<input type="color" aria-label={t.textColor} bind:value={textColor} {disabled} />
					<Button
						variant="secondary"
						class="format-button"
						aria-label={t.applyTextColor}
						title={t.applyTextColor}
						{disabled}
						onmousedown={(event) => event.preventDefault()}
						onclick={() => editor?.formatPresentation({ property: 'color', value: textColor })}
					>
						<span aria-hidden="true">A</span>
					</Button>
				</div>
			{/if}
			{#if config.backgroundColor}
				<div class="color-control">
					<input
						type="color"
						aria-label={t.backgroundColor}
						bind:value={backgroundColor}
						{disabled}
					/>
					<Button
						variant="secondary"
						class="format-button"
						aria-label={t.applyBackgroundColor}
						title={t.applyBackgroundColor}
						{disabled}
						onmousedown={(event) => event.preventDefault()}
						onclick={() =>
							editor?.formatPresentation({ property: 'background-color', value: backgroundColor })}
					>
						<span aria-hidden="true">▧</span>
					</Button>
				</div>
			{/if}
			{#if config.styles.length}
				<select
					aria-label={t.customStyle}
					{disabled}
					onchange={(event) => {
						const value = event.currentTarget.value;
						if (config.styles.some((style) => style.className === value))
							editor?.formatPresentation({ property: 'class', value });
						event.currentTarget.value = '';
					}}
				>
					<option value="">{t.customStyle}</option>
					{#each config.styles as style (style.className)}
						<option value={style.className}>{editorialStyleLabel(style, locale)}</option>
					{/each}
				</select>
			{/if}
		</div>
		<small>{t.formatHint}</small>
		<RichTextSurface
			bind:this={editor}
			{source}
			language={locale}
			{disabled}
			editorId={id}
			label={label ?? t.body}
			{onChange}
			{onFocus}
		/>
	{:else}
		<label for={id}>{label ?? t.body}</label>
		<textarea
			{id}
			value={source}
			rows="12"
			maxlength="20000"
			{disabled}
			onfocus={onFocus}
			oninput={(event) => onChange(event.currentTarget.value)}></textarea>
	{/if}
</div>

<style>
	.rich-text {
		display: grid;
		gap: var(--bo-space-3);
		min-width: 0;
	}
	.actions {
		display: flex;
		align-items: center;
		gap: var(--bo-space-2);
		flex-wrap: wrap;
	}
	.toolbar {
		gap: var(--bo-space-1);
		padding: var(--bo-space-1-5);
		background: var(--bo-surface-muted);
		border: 1px solid var(--bo-border);
		border-radius: var(--bo-radius-control);
	}
	.toolbar :global(.format-button) {
		min-width: var(--bo-editor-action-size);
		min-height: var(--bo-editor-action-size);
		padding: var(--bo-space-1) var(--bo-space-2);
		border-color: transparent;
		background: transparent;
	}
	.toolbar :global(.format-button:hover:not(:disabled)) {
		border-color: var(--bo-border);
		background: var(--bo-surface);
	}
	.toolbar :global(.format-strong) {
		font-weight: var(--bo-font-weight-heavy);
	}
	.toolbar :global(.format-em) {
		font-style: italic;
	}
	.toolbar :global(.format-u) {
		text-decoration: underline;
	}
	.color-control {
		display: flex;
		align-items: center;
		gap: var(--bo-space-1);
	}
	.color-control input {
		width: var(--bo-editor-action-size);
		height: var(--bo-editor-action-size);
		padding: var(--bo-space-0-75);
		border: 1px solid var(--bo-border);
		border-radius: var(--bo-radius-control);
		background: var(--bo-input);
	}
	.toolbar select {
		min-height: var(--bo-editor-action-size);
		max-width: 100%;
		color: var(--bo-text);
		background: var(--bo-input);
		border: 1px solid var(--bo-border);
		border-radius: var(--bo-radius-control);
		padding: var(--bo-space-1);
	}
	@media (pointer: coarse) {
		.toolbar :global(.format-button),
		.color-control input,
		.toolbar select {
			min-height: var(--bo-touch-target);
			min-width: var(--bo-touch-target);
		}
	}
	small {
		color: var(--bo-muted);
	}
	textarea {
		font: inherit;
		line-height: var(--bo-line-height-editor);
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		resize: vertical;
		padding: var(--bo-space-3-5);
		border: 1px solid var(--bo-border);
		border-radius: var(--bo-radius-control);
		background: var(--bo-input);
		color: var(--bo-text);
	}
	textarea:focus-visible {
		outline: var(--bo-focus-width) solid var(--bo-focus);
		outline-offset: var(--bo-focus-offset);
	}
</style>
