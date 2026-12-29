<script lang="ts">
	import { onMount } from 'svelte';
	import { richTextCopy } from './rich-text-copy';
	import {
		sourceToEditor,
		replaceEditorContent,
		editorToSource,
		rangeInside,
		insertFragment,
		formatSelection,
		type EditorialPresentation
	} from './rich-text-dom';

	let {
		source,
		language,
		disabled = false,
		editorId = 'editorial-html',
		label,
		onChange,
		onFocus
	}: {
		source: string;
		language: string | null;
		disabled?: boolean;
		editorId?: string;
		label?: string;
		onChange: (value: string) => void;
		onFocus: () => void;
	} = $props();

	const copy = $derived(richTextCopy(language));
	let root = $state<HTMLDivElement>();
	let compatible = $state(true);
	let rejected = $state(false);
	let lastSource: string | null = null;
	let remembered: Range | null = null;

	// Svelte owns the host element and the action owns its editable children.
	function mountEditor(node: HTMLDivElement): void {
		$effect(() => {
			if (source === lastSource) return;
			compatible = replaceEditorContent(node, source);
			lastSource = source;
			remembered = null;
			rejected = false;
		});
	}

	function remember(): void {
		if (!root) return;
		const selection = root.ownerDocument.getSelection();
		if (selection?.rangeCount) {
			const range = selection.getRangeAt(0);
			if (rangeInside(root, range)) remembered = range.cloneRange();
		}
	}

	onMount(() => {
		document.addEventListener('selectionchange', remember);
		return () => document.removeEventListener('selectionchange', remember);
	});

	function restoreRange(): Range | null {
		if (!root || disabled || !compatible) return null;
		const range =
			remembered && rangeInside(root, remembered)
				? remembered.cloneRange()
				: root.ownerDocument.createRange();
		if (!remembered || !rangeInside(root, remembered)) {
			range.selectNodeContents(root);
			range.collapse(false);
		}
		return range;
	}

	function focusRange(range: Range): void {
		if (!root) return;
		root.focus();
		const selection = root.ownerDocument.getSelection();
		selection?.removeAllRanges();
		selection?.addRange(range);
		remembered = range.cloneRange();
	}

	function publish(): void {
		if (!root || disabled || !compatible) return;
		const result = editorToSource(root);
		if (result === null || new TextEncoder().encode(result).length > 20000) {
			replaceEditorContent(root, lastSource ?? '');
			remembered = null;
			rejected = true;
			return;
		}
		rejected = false;
		lastSource = result;
		onChange(result);
		remember();
	}

	export function insertMarkup(value: string): boolean {
		if (!root) return false;
		const range = restoreRange();
		const safe = sourceToEditor(root.ownerDocument, value);
		if (!range || safe === null) return false;
		// Do not create nested links through the visual insert command.
		const element =
			range.startContainer instanceof Element
				? range.startContainer
				: range.startContainer.parentElement;
		if (element?.closest('a') && safe.querySelector('a')) return false;
		const next = insertFragment(root, range, safe);
		if (!next) return false;
		focusRange(next);
		publish();
		return true;
	}

	export function format(
		tag: 'p' | 'strong' | 'em' | 'u' | 'ul' | 'ol' | 'h2' | 'h3' | 'h4' | 'blockquote' | 'code'
	): boolean {
		if (!root) return false;
		const range = restoreRange();
		if (!range) return false;
		const next = formatSelection(root, range, tag);
		if (!next) return false;
		focusRange(next);
		publish();
		return true;
	}

	export function formatPresentation(presentation: EditorialPresentation): boolean {
		if (!root) return false;
		const range = restoreRange();
		if (!range) return false;
		const next = formatSelection(root, range, 'span', presentation);
		if (!next) return false;
		focusRange(next);
		publish();
		return true;
	}

	function paste(event: ClipboardEvent): void {
		event.preventDefault();
		if (!root) return;
		const range = restoreRange();
		if (!range) return;
		const fragment = root.ownerDocument.createDocumentFragment();
		const lines = (event.clipboardData?.getData('text/plain') ?? '')
			.replace(/\r\n?/g, '\n')
			.split('\n');
		lines.forEach((line, index) => {
			if (index > 0) fragment.append(root?.ownerDocument.createElement('br') ?? '');
			fragment.append(line);
		});
		const next = insertFragment(root, range, fragment);
		if (next) {
			focusRange(next);
			publish();
		}
	}

	function beforeInput(event: InputEvent): void {
		// Prevent browser-specific div/style markup on Enter; insert a controlled line break.
		if (event.inputType === 'insertParagraph' || event.inputType === 'insertLineBreak') {
			event.preventDefault();
			if (!root) return;
			const range = restoreRange();
			if (!range) return;
			const fragment = root.ownerDocument.createDocumentFragment();
			fragment.append(root.ownerDocument.createElement('br'));
			const next = insertFragment(root, range, fragment);
			if (next) {
				focusRange(next);
				publish();
			}
			return;
		}
		if (
			event.inputType.startsWith('format') ||
			['insertFromDrop', 'insertFromPaste', 'insertFromYank'].includes(event.inputType)
		)
			event.preventDefault();
	}
</script>

{#if !compatible}<p role="status">{copy.visualUnavailable}</p>{/if}
{#if rejected}<p role="alert">{copy.visualRejected}</p>{/if}
<div
	id={editorId}
	class="editable editorial-body"
	bind:this={root}
	use:mountEditor
	role="textbox"
	aria-label={label ?? copy.body}
	aria-multiline="true"
	aria-disabled={disabled || !compatible}
	tabindex={disabled || !compatible ? -1 : 0}
	contenteditable={!disabled && compatible}
	hidden={!compatible}
	onfocus={onFocus}
	oninput={publish}
	onpaste={paste}
	onbeforeinput={beforeInput}
	ondrop={(event) => event.preventDefault()}
></div>

<style>
	.editable {
		box-sizing: border-box;
		height: var(--bo-editor-height);
		min-height: var(--bo-editor-height);
		min-width: 0;
		overflow: auto;
		resize: vertical;
		line-height: var(--bo-line-height-editor);
		padding: var(--bo-space-3-5);
		border: 1px solid var(--bo-border);
		border-radius: var(--bo-radius-control);
		background: var(--bo-input);
		color: var(--bo-text);
		overflow-wrap: anywhere;
		white-space: pre-wrap;
	}
	.editable:focus-visible {
		outline: var(--bo-focus-width) solid var(--bo-focus);
		outline-offset: var(--bo-focus-offset);
	}
	.editable :global(a[data-editorial-href]) {
		color: var(--bo-primary);
		text-decoration: underline;
		cursor: text;
	}
</style>
