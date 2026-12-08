<script lang="ts" generics="Item extends { id: string }">
	import { onMount, type Snippet } from 'svelte';

	let {
		items,
		shown,
		children
	}: {
		/** Each item's `id` is its anchor: a link to `#id` opens its detail. */
		items: Item[];
		/** The item to show once the page is live. Before then, a `#id` in the address picks, or this one. */
		shown?: string;
		children: Snippet<[Item]>;
	} = $props();

	let live = $state(false);

	onMount(() => {
		live = true;
	});
</script>

<!-- Every item's detail is in the page, stacked in one place, so the panel is always as tall as its tallest item and
     nothing under it moves as the reader goes from one to the next. Without script, :target shows the item a #id link
     names; once the page is live, `shown` decides. -->
<div class="panel" data-live={live || undefined}>
	{#each items as item (item.id)}
		<div class="detail" id={item.id} data-shown={item.id === shown || undefined}>
			{@render children(item)}
		</div>
	{/each}
</div>

<style>
	/* One cell that every detail shares. The site's layout has no grid; this is only the stacking. */
	.panel {
		display: grid;
		margin-bottom: var(--gap-block);
	}

	.detail {
		grid-area: 1 / 1;
		visibility: hidden;
		scroll-margin-top: var(--space-5);
	}

	.panel:not([data-live]):not(:has(.detail:target)) .detail[data-shown],
	.panel:not([data-live]) .detail:target,
	.panel[data-live] .detail[data-shown] {
		visibility: visible;
	}

	.detail > :global(:last-child) {
		margin-bottom: 0;
	}
</style>
