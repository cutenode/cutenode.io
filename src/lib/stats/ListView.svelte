<script lang="ts">
	import type { MetricState } from './client.ts';
	import MetricFrame from './MetricFrame.svelte';
	import { listModel } from './shape.ts';

	let { title, state }: { title: string; state: MetricState } = $props();
</script>

<!-- Items people scan, like releases or waiting pull requests: the site's rows, each leading with its name. -->
<MetricFrame {title} {state} model={listModel} isEmpty={(items) => items.length === 0}>
	{#snippet children(items)}
		<ul class="rows items">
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