<script lang="ts">
	import type { Snippet } from 'svelte';
	import { uiLanguage } from '../api/locales';
	import { boComponentCopy } from './texts';

	let {
		open,
		title,
		onClose,
		placement = 'center',
		children
	}: {
		open: boolean;
		title: string;
		onClose: () => void;
		placement?: 'center' | 'right';
		children: Snippet;
	} = $props();

	let dialog: HTMLDialogElement;
	const titleId = $props.id();
	const closeLabel = $derived(boComponentCopy($uiLanguage).close);

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		if (!open && dialog.open) dialog.close();
	});
</script>

<dialog
	bind:this={dialog}
	class:drawer={placement === 'right'}
	aria-labelledby={titleId}
	onclose={onClose}
>
	<header class="bo-modal-heading">
		<h2 id={titleId}>{title}</h2>
		<button
			type="button"
			class="bo-modal-close"
			aria-label={closeLabel}
			onclick={() => dialog.close()}
		>
			×
		</button>
	</header>
	<div class="bo-modal-body">
		{@render children()}
	</div>
</dialog>

<style>
	dialog {
		width: min(var(--bo-modal-width), calc(100vw - var(--bo-space-8)));
		max-height: min(90vh, var(--bo-modal-max-height));
		margin: auto;
		padding: 0;
		border: 1px solid var(--bo-border);
		border-radius: var(--bo-radius-surface);
		box-shadow: var(--bo-shadow);
		background: var(--bo-surface);
		color: var(--bo-text);
	}
	dialog.drawer {
		width: min(var(--bo-drawer-width), 100vw);
		height: 100dvh;
		max-height: 100dvh;
		max-width: 100vw;
		margin: 0 0 0 auto;
		border-radius: 0;
		box-sizing: border-box;
	}
	dialog.drawer[open] {
		display: flex;
		flex-direction: column;
	}
	dialog.drawer .bo-modal-heading {
		flex-shrink: 0;
	}
	dialog.drawer .bo-modal-body {
		flex: 1;
		min-height: 0;
	}
	@media (prefers-reduced-motion: no-preference) {
		dialog.drawer[open] {
			animation: drawer-enter var(--bo-drawer-transition) ease-out;
		}
		@keyframes drawer-enter {
			from {
				transform: translateX(100%);
			}
			to {
				transform: translateX(0);
			}
		}
	}
	dialog::backdrop {
		background: var(--bo-modal-backdrop);
	}
	.bo-modal-heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--bo-space-4);
		padding: var(--bo-space-4-5) var(--bo-space-6);
		border-bottom: 1px solid var(--bo-border);
	}
	h2 {
		font-size: var(--bo-font-size-modal-title);
		letter-spacing: -0.035em;
		margin: 0;
		overflow-wrap: anywhere;
	}
	.bo-modal-close {
		background: transparent;
		border: 0;
		border-radius: var(--bo-radius-control);
		font-size: var(--bo-font-size-modal-close);
		cursor: pointer;
		color: var(--bo-text);
		min-width: var(--bo-touch-target);
		min-height: var(--bo-touch-target);
		flex-shrink: 0;
	}
	.bo-modal-close:hover {
		background: var(--bo-surface-muted);
	}
	.bo-modal-close:focus-visible {
		outline: var(--bo-focus-width) solid var(--bo-focus);
	}
	.bo-modal-body {
		padding: var(--bo-space-6);
		overflow-y: auto;
	}
</style>
