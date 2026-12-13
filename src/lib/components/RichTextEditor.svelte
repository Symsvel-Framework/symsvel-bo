<script lang="ts">
	import { uiLanguage } from '../api/locales';
	import Button from './Button.svelte';
	import RichTextSurface from './RichTextSurface.svelte';
	import { richTextCopy } from './rich-text-copy';

	const uid = $props.id();
	let {
		source,
		onChange,
		disabled = false,
		allowSource = false,
		label,
		editorId,
		language,
		onFocus = () => {}
	}: {
		source: string;
		onChange: (value: string) => void;
		disabled?: boolean;
		allowSource?: boolean;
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
	const formats = [
		['strong', 'bold'],
		['em', 'italic'],
		['u', 'underline'],
		['p', 'paragraph'],
		['h2', 'heading2'],
		['h3', 'heading3'],
		['h4', 'heading4'],
		['ul', 'bulletList'],
		['ol', 'numberedList'],
		['blockquote', 'quote'],
		['code', 'code']
	] as const;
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
		<div class="actions" role="group" aria-label={t.toolbar}>
			{#each formats as [tag, key] (tag)}
				<Button
					variant="secondary"
					{disabled}
					onmousedown={(event) => event.preventDefault()}
					onclick={() => editor?.format(tag)}
				>
					{t[key]}
				</Button>
			{/each}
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
		gap: 0.75rem;
		min-width: 0;
	}
	.actions {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
	small {
		color: var(--bo-muted);
	}
	textarea {
		font: inherit;
		line-height: 1.5;
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		resize: vertical;
		padding: 14px;
		border: 1px solid var(--bo-border);
		border-radius: var(--bo-radius-control);
		background: var(--bo-input);
		color: var(--bo-text);
	}
	textarea:focus-visible {
		outline: 2px solid var(--bo-focus);
		outline-offset: 2px;
	}
</style>
