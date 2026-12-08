<script lang="ts">
	import { onMount } from 'svelte';
	import ChartFrame from '#lib/chart/ChartFrame.svelte';
	import DetailPanel from '#lib/chart/DetailPanel.svelte';
	import Timeline from '#lib/chart/Timeline.svelte';
	import { followHash, writeHash } from '#lib/chart/deep-link.ts';
	import { timeScale, type IsoDay } from '#lib/chart/scale.ts';
	import type { LegendEntry, SegmentStyle, TimelineRow } from '#lib/chart/timeline.ts';
	import PageSection from '#lib/components/PageSection.svelte';
	import { day } from '#lib/format.ts';
	import {
		featured,
		firstDay,
		lineName,
		phaseAt,
		phaseName,
		phaseSpans,
		status,
		summary,
		type PhaseSpan,
		type ReleaseChart,
		type ReleaseLine
	} from './release-lines.ts';

	let { data }: { data: ReleaseChart } = $props();

	// Ink only: support gets heavier as a line matures, and maintenance is the same bar, outlined.
	const STYLE: Record<PhaseSpan['phase'], SegmentStyle> = {
		alpha: 'dotted',
		current: 'thin',
		lts: 'thick',
		maintenance: 'hollow'
	};

	const lines = $derived(data.lines);
	const today = $derived(data.today);

	// The line a #v22 link or a pick names; the pointer's line wins while it's over the chart.
	let linked = $state<string>();
	let hovered = $state<string>();
	let cursor = $state<IsoDay>();

	const selected = $derived(linked ?? featured(lines, today));
	const on = $derived(cursor ?? today);

	const scale = $derived(timeScale([...lines.flatMap((line) => [firstDay(line), line.dates.end]), today]));
	const rows = $derived(
		lines.map((line): TimelineRow & { line: ReleaseLine } => ({
			id: line.id,
			label: lineName(line),
			segments: phaseSpans(line).map(({ phase, from, to }) => ({ from, to, style: STYLE[phase] })),
			line
		}))
	);
	const legend = $derived<LegendEntry[]>([
		{ style: 'thin', label: 'current' },
		{ style: 'thick', label: 'active LTS' },
		{ style: 'hollow', label: 'maintenance' },
		...(lines.some((line) => line.dates.alpha) ? [{ style: 'dotted' as const, label: 'alpha' }] : [])
	]);

	const table = $derived({
		label: 'every line as a table',
		columns: ['line', 'codename', 'current', 'active LTS', 'maintenance', 'end of life', `on ${day(today)}`],
		rows: lines.map((line) => ({
			id: line.id,
			cells: [
				{ text: line.id, href: `#${line.id}` },
				line.codename ?? '',
				day(line.dates.start),
				line.dates.lts ? day(line.dates.lts) : '',
				line.dates.maintenance ? day(line.dates.maintenance) : '',
				day(line.dates.end),
				phaseName(line, phaseAt(line, today))
			]
		}))
	});

	onMount(() => followHash(lines.map(({ id }) => id), (id) => (linked = id)));

	const select = (id: string) => {
		linked = id;
		void writeHash(id);
	};
</script>

<PageSection id="release-lines" label="release lines">
	{#if lines.length === 0}
		<p class="muted">
			no release data in this build. the schedule is in <a href="https://github.com/nodejs/Release#release-schedule"
				>nodejs/Release</a
			>.
		</p>
	{:else}
		<ChartFrame caption={summary(lines, today)} {table}>
			<DetailPanel items={lines} shown={hovered ?? selected}>
				{#snippet children(line)}
					<p class="name">{lineName(line)}</p>
					<p class="status">{status(line, on)}</p>
					<ul class="details">
						{#each phaseSpans(line) as span (span.phase)}<li>{phaseName(line, span.phase)} {day(span.from)}</li>{/each}
						<li>end of life {day(line.dates.end)}</li>
					</ul>
					<p class="muted">
						{#if line.newestLts}newest LTS {line.newestLts}.{/if}
						<a href="#{line.id}">link to {line.id}</a>
					</p>
				{/snippet}
			</DetailPanel>
			<Timeline
				{rows}
				{scale}
				marker={today}
				markerLabel="as of {day(today)}"
				label="Node.js release lines, {scale.domain[0].slice(0, 4)} to {scale.domain[1].slice(0, 4)}"
				{legend}
				{selected}
				onselect={select}
				describe={(row, at) => `${row.label} on ${day(at)}: ${status(row.line, at)}`}
				bind:hovered
				bind:cursor
			/>
		</ChartFrame>
	{/if}
</PageSection>

<style>
	/* The line's name leads the panel at the lead size; its status sits right under it. */
	.name {
		margin-bottom: var(--space-1);
		font-size: var(--text-lead);
		line-height: 1.3;
	}

	/* Two lines' room at phone width, so a longer status never pushes the chart down while scrubbing. */
	.status {
		margin-bottom: var(--gap-tight);
		min-height: 3.2em;
	}

	@media (min-width: 40rem) {
		.status {
			min-height: 1.6em;
		}
	}

	.details {
		display: flex;
		margin-bottom: var(--gap-tight);
	}
</style>
