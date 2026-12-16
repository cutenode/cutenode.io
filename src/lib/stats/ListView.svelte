<script lang="ts">
	import type { MetricState } from './client.ts';
	import MetricFrame from './MetricFrame.svelte';
	import { listModel } from './shape.ts';

	let { title, state }: { title: string; state: MetricState } = $props();
</script>

<!-- Items people scan, like releases or waiting pull requests: the site's rows, each leading with its name. -->
<MetricFrame {title} {state} model={listModel} isEmpty={(items) => items.length === 0}>
	{#snippet children(items)}
		<ul class="rows">
			{#each items as item, index (index)}
				<li>
					<span class="line">{#if item.href}<a href={item.href}>{item.text}</a>{:else}<span>{item.text}</span>{/if}</span>
					{#if item.details.length > 0}
						<ul class="details">
							{#each item.details as detail (detail)}<li>{detail}</li>{/each}
						</ul>
					{/if}
				</li>
			{/each}
		</ul>
	{/snippet}
</MetricFrame>

<style>
	/* Rows here are a metric's items, not the page's links, so they sit closer than the index's 3rem. */
	.rows > li {
		padding-block: var(--space-3);
	}

	.rows {
		margin-bottom: var(--gap-block);
	}

	/* Details that wrap keep the item gap between their lines, since their text is trimmed to cap height. */
	.details {
		row-gap: var(--gap-item);
		margin: var(--gap-item) 0 0;
	}
</style>
