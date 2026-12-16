<script lang="ts">
	import ChartFrame from '#lib/chart/ChartFrame.svelte';
	import { day } from '#lib/format.ts';
	import type { MetricState } from './client.ts';
	import MetricFrame from './MetricFrame.svelte';
	import { formatValue, timeseriesModel, type Series } from './shape.ts';

	let { title, state }: { title: string; state: MetricState } = $props();

	// The plot's height in viewBox units. Its width is 100, so the line stretches to any column without script.
	const HEIGHT = 40;

	/**
	 * The series as a line from the first day to the last, drawn up from zero. The top is a quarter over the series' own
	 * peak, so a flat line still reads as a line and not as a rule.
	 */
	const points = ({ values }: Series) => {
		const top = Math.max(...values) * 1.25 || 1;
		const step = values.length > 1 ? 100 / (values.length - 1) : 0;

		return values
			.map((value, index) => `${Math.round(index * step * 100) / 100},${Math.round((1 - value / top) * HEIGHT * 100) / 100}`)
			.join(' ');
	};
</script>

<!-- Numbers by day, one small line per series, with every value as a table for anyone who'd rather read. -->
<MetricFrame {title} {state} model={timeseriesModel} isEmpty={(series) => series.days.length === 0}>
	{#snippet children({ days, series })}
		<div class="chart">
		<ChartFrame
			caption="{days.length} {days.length === 1 ? 'day' : 'days'}, {day(days[0])} to {day(days[days.length - 1])}."
			table={{
				label: 'every day as a table',
				columns: ['day', ...series.map((line) => line.label)],
				rows: days.map((entry, index) => ({
					id: entry,
					cells: [day(entry), ...series.map((line) => formatValue(line.values[index]))]
				}))
			}}
		>
			<ul>
				{#each series as line (line.label)}
					<li>
						<span class="line">
							<span>{line.label}</span>
							<span class="details"><span>latest {line.latest}</span><span>peak {formatValue(Math.max(...line.values))}</span></span>
						</span>
						<svg viewBox="0 0 100 {HEIGHT}" preserveAspectRatio="none" aria-hidden="true">
							<polyline points={points(line)} vector-effect="non-scaling-stroke" />
						</svg>
					</li>
				{/each}
			</ul>
		</ChartFrame>
		</div>
	{/snippet}
</MetricFrame>

<style>
	.chart {
		margin-bottom: var(--gap-block);
	}

	ul {
		padding: 0;
		list-style: none;
	}

	li + li {
		margin-top: var(--gap-block);
	}

	.line {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: baseline;
		gap: 0 var(--space-6);
	}

	/* Ink on paper, with a rule for the baseline, like the site's other charts. */
	svg {
		display: block;
		width: 100%;
		height: 2.5rem;
		margin-top: var(--space-1);
		border-bottom: 1px solid var(--rule);
		overflow: visible;
	}

	polyline {
		fill: none;
		stroke: var(--ink);
		stroke-width: 1.5;
		stroke-linejoin: round;
	}
</style>
