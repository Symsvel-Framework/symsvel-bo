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
		width: min(600px, calc(100vw - 32px));
		max-height: min(90vh, 900px);
		margin: auto;
		padding: 0;
		border: 1px solid var(--bo-border);
		border-radius: var(--bo-radius-surface);
		box-shadow: var(--bo-shadow);
		background: var(--bo-surface);
		color: var(--bo-text);
	}
	dialog.drawer {
		width: min(540px, 100vw);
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
			animation: drawer-enter 160ms ease-out;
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
		background: rgba(0, 0, 0, 0.62);
	}
	.bo-modal-heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: 18px 24px;
		border-bottom: 1px solid var(--bo-border);
	}
	h2 {
		font-size: 1.4rem;
		letter-spacing: -0.035em;
		margin: 0;
		overflow-wrap: anywhere;
	}
	.bo-modal-close {
		background: transparent;
		border: 0;
		border-radius: var(--bo-radius-control);
		font-size: 1.7rem;
		cursor: pointer;
		color: var(--bo-text);
		min-width: 44px;
		min-height: 44px;
		flex-shrink: 0;
	}
	.bo-modal-close:hover {
		background: var(--bo-surface-muted);
	}
	.bo-modal-close:focus-visible {
		outline: 2px solid var(--bo-focus);
	}
	.bo-modal-body {
		padding: 24px;
		overflow-y: auto;
	}
</style>
