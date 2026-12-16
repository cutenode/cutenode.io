<script module lang="ts">
	import { dataModel } from '../data.ts';

	/** The version of the activity metric's data this panel draws; any other gets the generic view. */
	export const version = 1;

	const model = dataModel('activity', version);
</script>

<script lang="ts">
	import ChartFrame from '#lib/chart/ChartFrame.svelte';
	import DailyBars, { peak, type BarStack } from '#lib/chart/DailyBars.svelte';
	import { count, day } from '#lib/format.ts';
	import { label } from '../shape.ts';
	import type { MetricState } from '../client.ts';
	import MetricFrame from '../MetricFrame.svelte';
	import type { Activity } from '../types.gen.ts';

	let { title, state }: { title: string; state: MetricState } = $props();

	type Day = Activity['daily'][number];

	const FIELDS = [
		'issues_opened',
		'prs_opened',
		'completed',
		'not_planned',
		'other_closed',
		'merged',
		'closed_unmerged'
	] as const;

	// Issues in ink and pull requests in grey, opened above the line and closed below it.
	const opened = (daily: Day[]): BarStack[] => [
		{ label: 'issues', tone: 'ink', values: daily.map((entry) => entry.issues_opened) },
		{ label: 'pull requests', tone: 'soft', values: daily.map((entry) => entry.prs_opened) }
	];

	const closed = (daily: Day[]): BarStack[] => [
		{ label: 'issues', tone: 'ink', values: daily.map((entry) => entry.completed + entry.not_planned + entry.other_closed) },
		{ label: 'pull requests', tone: 'soft', values: daily.map((entry) => entry.merged + entry.closed_unmerged) }
	];

	const sum = (stacks: BarStack[]) => stacks.reduce((total, { values }) => total + values.reduce((a, b) => a + b, 0), 0);

	const caption = (daily: Day[]) =>
		`over ${count(daily.length, 'day')}: ${sum(opened(daily))} opened, ${sum(closed(daily))} closed, ${daily.reduce((total, entry) => total + entry.merged, 0)} of them merged.`;
</script>

<!-- What happened each day: issues and pull requests opened above the line, closed below it. -->
<MetricFrame {title} {state} {model} isEmpty={({ daily }) => daily.length === 0}>
	{#snippet children({ daily })}
		{@const up = opened(daily)}
		{@const down = closed(daily)}
		<ChartFrame
			caption={caption(daily)}
			table={{
				label: 'every day as a table',
				columns: ['day', ...FIELDS.map(label)],
				rows: daily.map((entry) => ({ id: entry.day, cells: [day(entry.day), ...FIELDS.map((field) => String(entry[field]))] }))
			}}
		>
			<DailyBars
				label="opened above the line, up to {peak(up)} a day, and closed below it, up to {peak(down)}"
				days={daily.map((entry) => entry.day)}
				{up}
				{down}
			/>
		</ChartFrame>
	{/snippet}
</MetricFrame>
