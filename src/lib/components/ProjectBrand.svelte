<script lang="ts">
	let { name }: { name: string } = $props();

	// This optional project-owned asset is never distributed as a native file.
	const logo = import.meta.glob<string>('../project-brand/logo.png', {
		eager: true,
		query: '?url',
		import: 'default'
	})['../project-brand/logo.png'];
	let failed = $state(false);
</script>

{#if logo && !failed}
	<img class="bo-project-logo" src={logo} alt={name} onerror={() => (failed = true)} />
{:else}
	<strong>{name}</strong>
{/if}
