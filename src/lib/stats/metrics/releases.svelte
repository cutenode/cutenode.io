<script module lang="ts">
	import { dataModel } from '../data.ts';

	/** The version of the releases metric's data this panel draws; any other gets the generic view. */
	export const version = 1;

	const model = dataModel('releases', version);
</script>

<script lang="ts">
	import { day } from '#lib/format.ts';
	import type { MetricState } from '../client.ts';
	import MetricFrame from '../MetricFrame.svelte';
	import { isHttpUrl } from '../shape.ts';

	let { title, state }: { title: string; state: MetricState } = $props();
</script>

<!-- Each release by version, newest first as the API sends them, with its day and whether it's a prerelease. -->
<MetricFrame {title} {state} {model} isEmpty={({ items }) => items.length === 0}>
	{#snippet children({ items })}
		<ul class="rows items">
			{#each items as item (item.version)}
				<li>
					<span class="line">
						{#if isHttpUrl(item.url)}<a href={item.url}>{item.version}</a>{:else}<span>{item.version}</span>{/if}
						<span class="details">
							{#if item.prerelease}<span>prerelease</span>{/if}
							{#if item.published_at}<span>{day(item.published_at)}</span>{/if}
						</span>
					</span>
				</li>
			{/each}
		</ul>
	{/snippet}
</MetricFrame>