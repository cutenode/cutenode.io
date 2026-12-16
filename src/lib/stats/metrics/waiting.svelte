<script module lang="ts">
	import { dataModel } from '../data.ts';

	/** The version of the waiting metric's data this panel draws; any other gets the generic view. */
	export const version = 1;

	const model = dataModel('waiting', version);
</script>

<script lang="ts">
	import { count, day } from '#lib/format.ts';
	import type { MetricState } from '../client.ts';
	import MetricFrame from '../MetricFrame.svelte';
	import { isHttpUrl } from '../shape.ts';

	let { title, state }: { title: string; state: MetricState } = $props();
</script>

<!-- The oldest pull requests from people outside the project, each with how long it's waited and whether anyone has
     answered yet. -->
<MetricFrame {title} {state} {model} isEmpty={({ items }) => items.length === 0}>
	{#snippet children({ items })}
		<ul class="rows items">
			{#each items as item (item.number)}
				<li>
					<span class="line">{#if isHttpUrl(item.url)}<a href={item.url}>{item.title}</a>{:else}<span>{item.title}</span>{/if}</span>
					<ul class="details">
						<li>#{item.number}</li>
						{#if item.author}<li>by {item.author}</li>{/if}
						<li>waiting {count(item.age_days, 'day')}</li>
						<li>
							{item.first_maintainer_response_at ? `first reply ${day(item.first_maintainer_response_at)}` : 'no reply yet'}
						</li>
					</ul>
				</li>
			{/each}
		</ul>
	{/snippet}
</MetricFrame>