<script module lang="ts">
	import { dataModel } from '../data.ts';

	/** The version of the downloads metric's data this panel draws; any other gets the generic view. */
	export const version = 1;

	const model = dataModel('downloads', version);
</script>

<script lang="ts">
	import ChartFrame from '#lib/chart/ChartFrame.svelte';
	import DailyBars, { peak } from '#lib/chart/DailyBars.svelte';
	import { count, day } from '#lib/format.ts';
	import type { MetricState } from '../client.ts';
	import MetricFrame from '../MetricFrame.svelte';
	import type { Downloads } from '../types.gen.ts';

	let { title, state }: { title: string; state: MetricState } = $props();

	const REGISTRIES: Record<Downloads['registry'], string> = { npm: 'npm', crates: 'crates.io' };

	const caption = ({ registry, package: name, daily, total }: Downloads) =>
		`${count(daily.reduce((sum, entry) => sum + entry.total, 0), 'download')} of ${name} from ${REGISTRIES[registry]} over ${count(daily.length, 'day')}, and ${total.toLocaleString('en')} in all.`;
</script>

<!-- Downloads a day from the package's registry, with the all-time count in the caption. -->
<MetricFrame {title} {state} {model} isEmpty={({ daily }) => daily.length === 0}>
	{#snippet children(downloads)}
		{@const bars = [{ label: 'downloads', tone: 'ink' as const, values: downloads.daily.map((entry) => entry.total) }]}
		<ChartFrame
			caption={caption(downloads)}
			table={{
				label: 'every day as a table',
				columns: ['day', 'downloads'],
				rows: downloads.daily.map((entry) => ({ id: entry.day, cells: [day(entry.day), entry.total.toLocaleString('en')] }))
			}}
		>
			<DailyBars label="up to {peak(bars).toLocaleString('en')} a day" days={downloads.daily.map((entry) => entry.day)} up={bars} />
		</ChartFrame>
	{/snippet}
</MetricFrame>
