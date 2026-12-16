<script lang="ts">
	import type { MetricState } from './client.ts';
	import MetricFrame from './MetricFrame.svelte';
	import { statModel } from './shape.ts';

	let { title, state }: { title: string; state: MetricState } = $props();
</script>

<!-- A few named numbers: stars and forks, or a coverage percentage and its counts. -->
<MetricFrame {title} {state} model={statModel} isEmpty={(stats) => stats.length === 0}>
	{#snippet children(stats)}
		<dl>
			{#each stats as stat (stat.label)}
				<div>
					<dt>{stat.label}</dt>
					<dd>{stat.value}</dd>
				</div>
			{/each}
		</dl>
	{/snippet}
</MetricFrame>

<style>
	/* Each value under its label, the pairs side by side and wrapping as the column narrows. */
	dl {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap-block) var(--space-6);
	}

	dt {
		color: var(--ink-soft);
		font-size: var(--text-small);
	}

	dd {
		margin: 0;
		font-size: var(--text-lead);
		font-variant-numeric: tabular-nums;
	}
</style>
