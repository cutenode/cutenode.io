<script module lang="ts">
	/** How a stack is filled. Charts are ink only (DESIGN.md), so stacks differ by fill, never color. */
	export type BarTone = 'ink' | 'soft' | 'hatch' | 'hollow';

	/** One value per day. A day's stacks sit in the order given, the first on the baseline. */
	export type BarStack = { label: string; tone: BarTone; values: number[] };

	/** The tallest day, all stacks together: what the chart's height stands for. */
	export const peak = (stacks: BarStack[]) =>
		Math.max(0, ...(stacks[0]?.values.map((_, index) => stacks.reduce((sum, stack) => sum + stack.values[index], 0)) ?? []));
</script>

<script lang="ts">
	import { day } from '#lib/format.ts';
	import type { IsoDay } from './scale.ts';

	let {
		label,
		days,
		up,
		down = [],
		key = true
	}: {
		/** What the bars are and how tall they get, in a line above them. */
		label: string;
		days: IsoDay[];
		/** Stacks drawn up from the baseline. */
		up: BarStack[];
		/** Stacks drawn down from it, for a count that goes the other way: closed under opened. */
		down?: BarStack[];
		/** Whether to name the fills. Off for the second of two charts that share one key. */
		key?: boolean;
	} = $props();

	const upPeak = $derived(peak(up));
	const downPeak = $derived(peak(down));
	// The baseline sits where the two peaks meet, so a bar's length means the same above and below it.
	const upShare = $derived(upPeak + downPeak > 0 ? upPeak / (upPeak + downPeak) : 1);
	// Each fill once, even when it's drawn both above and below the line.
	const legend = $derived([...up, ...down].filter((stack, index, all) => all.findIndex((other) => other.label === stack.label) === index));
</script>

{#snippet half(stacks: BarStack[], top: number, side: 'up' | 'down')}
	<div class="half {side}">
		{#each days as entry, index (entry)}
			<span class="day">
				{#each stacks as stack (stack.label)}
					{#if stack.values[index] > 0}
						<span class={stack.tone} style:height="{(stack.values[index] / top) * 100}%"></span>
					{/if}
				{/each}
			</span>
		{/each}
	</div>
{/snippet}

<!-- A bar a day, as percentages of the plot, so a prerendered chart fits any width with no script. The drawing is
     hidden from screen readers: the chart's caption and table say the same in words. -->
<div class="bars">
	<p class="label">{label}</p>
	{#if key && legend.length > 1}
		<ul class="legend" aria-label="key">
			{#each legend as stack (stack.label)}
				<li><span class="swatch {stack.tone}"></span>{stack.label}</li>
			{/each}
		</ul>
	{/if}
	<div class="plot" aria-hidden="true" style:--days={days.length} style:--up={upShare}>
		{@render half(up, upPeak, 'up')}
		{#if downPeak > 0}{@render half(down, downPeak, 'down')}{/if}
	</div>
	<p class="range" aria-hidden="true"><span>{day(days[0])}</span><span>{day(days[days.length - 1])}</span></p>
</div>

<style>
	.bars {
		margin-bottom: var(--gap-block);
	}

	.label {
		margin-bottom: var(--gap-tight);
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-5);
		margin: 0 0 var(--gap-tight);
		padding: 0;
		color: var(--ink-soft);
		font-size: var(--text-small);
		list-style: none;
	}

	.legend li {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
	}

	.swatch {
		width: 0.75rem;
		height: 0.75rem;
	}

	.plot {
		display: flex;
		flex-direction: column;
		height: 6rem;
	}

	/* Each half grows by its peak's share of the plot, so the baseline lands where the bars say it should. */
	.half {
		display: flex;
		align-items: stretch;
		/* A fifth of each day's slot, so bars stay apart at 7 days and still show at 90. */
		gap: calc(20% / var(--days));
	}

	.up {
		flex: var(--up) 1 0;
		border-bottom: 1px solid var(--rule);
	}

	/* With bars on both sides, the line between them is what the chart is read from, so it takes the darker grey. */
	.plot:has(.down) .up {
		border-bottom-color: var(--ink-soft);
	}

	.down {
		flex: calc(1 - var(--up)) 1 0;
	}

	.day {
		display: flex;
		flex: 1 1 0;
		flex-direction: column-reverse;
	}

	.down .day {
		flex-direction: column;
	}

	.day > span {
		flex: none;
	}

	.ink {
		background: var(--ink);
	}

	.soft {
		background: var(--ink-soft);
	}

	.hatch {
		background: repeating-linear-gradient(-45deg, var(--ink-soft) 0 1px, transparent 1px 3px);
	}

	.hollow {
		box-shadow: inset 0 0 0 1px var(--ink-soft);
	}

	.range {
		display: flex;
		justify-content: space-between;
		margin: var(--space-1) 0 0;
		color: var(--ink-soft);
		font-size: var(--text-small);
	}
</style>
