<script lang="ts">
	import type { Tick } from './scale.ts';

	/** `top` is where gridlines start, under the labels; `bottom` is where they stop. Both in pixels. */
	let { ticks, top, bottom }: { ticks: Tick[]; top: number; bottom: number } = $props();
</script>

<!-- A year's gridline on every tick and a label on the named ones, inside a chart's own svg. Positions are percentages
     across the plot (see timeScale), so the axis fits any width without measuring. -->
<g class="axis">
	{#each ticks as tick (tick.day)}
		<line class:labelled={!!tick.label} x1="{tick.x}%" x2="{tick.x}%" y1={top} y2={bottom} />
		{#if tick.label}
			<!-- The first and last labels sit inside the plot instead of hanging off its edges. -->
			<text x="{tick.x}%" y={top - 8} text-anchor={tick.x === 0 ? 'start' : tick.x === 100 ? 'end' : 'middle'}
				>{tick.label}</text
			>
		{/if}
	{/each}
</g>

<style>
	line {
		stroke: var(--rule);
		stroke-width: 1;
	}

	/* Named years run a little darker, so the eye can count from them. */
	line.labelled {
		stroke: var(--ink-soft);
		stroke-dasharray: 1 3;
	}

	text {
		fill: var(--ink-soft);
		font-size: var(--text-small);
		font-variant-numeric: tabular-nums;
	}
</style>
