<script module lang="ts">
	import { dataModel } from '../data.ts';

	/** The version of the backlog metric's data this panel draws; any other gets the generic view. */
	export const version = 1;

	const model = dataModel('backlog', version);
</script>

<script lang="ts">
	import ChartFrame from '#lib/chart/ChartFrame.svelte';
	import DailyBars, { peak, type BarStack } from '#lib/chart/DailyBars.svelte';
	import { count, day } from '#lib/format.ts';
	import type { MetricState } from '../client.ts';
	import MetricFrame from '../MetricFrame.svelte';
	import type { Backlog } from '../types.gen.ts';

	let { title, state }: { title: string; state: MetricState } = $props();

	type Sample = Backlog['samples'][number];

	// Oldest first, so what's waited longest sits on the baseline in the darkest ink.
	const BUCKETS = [
		{ key: 'gt_90d', label: 'over 90 days', tone: 'ink' },
		{ key: 'd30_90', label: '30 to 90 days', tone: 'soft' },
		{ key: 'd7_30', label: '7 to 30 days', tone: 'hatch' },
		{ key: 'lt_7d', label: 'under 7 days', tone: 'hollow' }
	] as const;

	const KINDS = [
		{ key: 'issues', label: 'issues' },
		{ key: 'prs', label: 'pull requests' }
	] as const;

	const stacks = (samples: Sample[], kind: (typeof KINDS)[number]['key']): BarStack[] =>
		BUCKETS.map(({ key, label, tone }) => ({ label, tone, values: samples.map((sample) => sample[kind][key]) }));

	const caption = (samples: Sample[]) => {
		const { day: last, issues, prs } = samples[samples.length - 1];

		return `on ${day(last)}, ${count(issues.open, 'issue')} and ${count(prs.open, 'pull request')} were open, ${issues.gt_90d + prs.gt_90d} for over 90 days.`;
	};
</script>

<!-- How many issues and pull requests were open each day, split by how long each had been open. -->
<MetricFrame {title} {state} {model} isEmpty={({ samples }) => samples.length === 0}>
	{#snippet children({ samples })}
		{@const days = samples.map((sample) => sample.day)}
		<ChartFrame
			caption={caption(samples)}
			table={{
				label: 'every day as a table',
				columns: ['day', ...KINDS.flatMap(({ label }) => [`${label} open`, ...BUCKETS.map((bucket) => `${label} ${bucket.label}`)])],
				rows: samples.map((sample) => ({
					id: sample.day,
					cells: [
						day(sample.day),
						...KINDS.flatMap(({ key }) => [sample[key].open, ...BUCKETS.map((bucket) => sample[key][bucket.key])].map(String))
					]
				}))
			}}
		>
			{#each KINDS as kind, index (kind.key)}
				{@const bars = stacks(samples, kind.key)}
				<DailyBars label="{kind.label}, up to {peak(bars)} open" {days} up={bars} key={index === 0} />
			{/each}
		</ChartFrame>
	{/snippet}
</MetricFrame>
