<script lang="ts" generics="Row extends TimelineRow">
	import { day } from '#lib/format.ts';
	import TimeAxis from './TimeAxis.svelte';
	import type { IsoDay, TimeScale } from './scale.ts';
	import type { LegendEntry, SegmentStyle, TimelineRow } from './timeline.ts';

	let {
		rows,
		scale,
		marker,
		markerLabel,
		label,
		legend,
		selected,
		onselect,
		describe,
		hovered = $bindable(),
		cursor = $bindable()
	}: {
		rows: Row[];
		scale: TimeScale;
		/** The day the chart is read from, drawn as a solid rule through every row: for most charts, the build day. */
		marker: IsoDay;
		markerLabel: string;
		/** The plot's accessible name. */
		label: string;
		legend: LegendEntry[];
		/** The row picked by a click, an arrow key or a link, if any. */
		selected?: string;
		onselect: (id: string) => void;
		/** What a screen reader hears after a key moves the selection or the day: the row on that day. */
		describe: (row: Row, on: IsoDay) => string;
		/** The row under the pointer, if any. */
		hovered?: string;
		/** The day being scrubbed to; nothing means the marker's day. */
		cursor?: IsoDay;
	} = $props();

	// Pixels down the plot: year labels on top, then one track per row, then the scrubbed day's label.
	const AXIS = 32;
	const ROW = 24;
	const FOOT = 28;

	const uid = $props.id();
	const active = $derived(hovered ?? selected);
	const at = $derived(cursor ?? marker);
	const height = $derived(AXIS + rows.length * ROW + FOOT);
	const bottom = $derived(AXIS + rows.length * ROW);

	// Only keys speak, so the pointer never floods a screen reader.
	let speaking = $state(false);
	const activeRow = $derived(rows.find((row) => row.id === active));
	const spoken = $derived(speaking && activeRow ? describe(activeRow, at) : '');

	const lastDay = (row: TimelineRow) => row.segments[row.segments.length - 1].to;

	// A label sits on whichever side of its track has more room: before the start for late lines, after the end for
	// early ones. Both are percentages, so the choice is the same at every width.
	const labelPlace = (row: TimelineRow) => {
		const start = scale.x(row.segments[0].from);
		const end = scale.x(lastDay(row));
		const after = 100 - end > start;

		return { x: after ? end : start, dx: after ? 8 : -8, anchor: after ? 'start' : 'end' };
	};

	// Text anchors for a label at x%, kept inside the plot near either edge.
	const anchorAt = (x: number) => (x < 12 ? 'start' : x > 88 ? 'end' : 'middle');

	const rowAt = (target: EventTarget | null) =>
		(target instanceof Element && target.closest('[data-row]')?.getAttribute('data-row')) || undefined;

	// The drawing spans the plot's full width, so the plot's own box turns a pointer into a day.
	const dayAt = (event: PointerEvent & { currentTarget: HTMLElement }) => {
		const box = event.currentTarget.getBoundingClientRect();

		return scale.day(((event.clientX - box.left) / box.width) * 100);
	};

	const pick = (id: string | undefined) => {
		if (id === undefined) return;
		hovered = undefined;
		onselect(id);
	};

	const keydown = (event: KeyboardEvent) => {
		const index = rows.findIndex((row) => row.id === active);
		const step = (months: number) => (cursor = scale.step(at, months));
		const actions: Record<string, () => void> = {
			ArrowUp: () => pick(rows[Math.max(index - 1, 0)].id),
			ArrowDown: () => pick(rows[Math.min(index + 1, rows.length - 1)].id),
			ArrowLeft: () => step(event.shiftKey ? -12 : -1),
			ArrowRight: () => step(event.shiftKey ? 12 : 1),
			PageUp: () => step(-12),
			PageDown: () => step(12),
			Home: () => (cursor = scale.domain[0]),
			End: () => (cursor = scale.domain[1]),
			Escape: () => (cursor = undefined)
		};
		const action = actions[event.key];

		if (!action) return;
		event.preventDefault();
		action();
		hovered = undefined;
		speaking = true;
	};

	const pointerleave = (event: PointerEvent) => {
		// A finger lifting off a phone leaves the day where it was scrubbed to; a mouse leaving puts it back.
		if (event.pointerType !== 'mouse') return;
		hovered = undefined;
		cursor = undefined;
	};
</script>

{#snippet mark(style: SegmentStyle, x1: number, x2: number, y: number)}
	{#if style === 'thick'}
		<rect class="thick" x="{x1}%" width="{x2 - x1}%" y={y - 3} height="6" />
	{:else if style === 'hollow'}
		<rect class="hollow" x="{x1}%" width="{x2 - x1}%" y={y - 2.5} height="5" />
	{:else}
		<line class={style} x1="{x1}%" x2="{x2}%" y1={y} y2={y} />
	{/if}
{/snippet}

<div class="timeline">
	<ul class="legend" aria-label="key">
		{#each legend as entry (entry.style)}
			<li>
				<svg aria-hidden="true" width="28" height="12">{@render mark(entry.style, 0, 100, 6)}</svg>{entry.label}
			</li>
		{/each}
		<li>
			<svg aria-hidden="true" width="28" height="12"><line class="marker" x1="50%" x2="50%" y1="0" y2="12" /></svg
			>{markerLabel}
		</li>
	</ul>
	<p class="muted hint" id="{uid}-hint">
		hover or tap a line for its dates. on a keyboard, focus the chart: up and down pick a line, left and right move
		through time.
	</p>

	<!-- One tab stop for the whole plot: arrow keys move through it, and the panel and live region say where you are.
	     The drawing itself is hidden from screen readers, which get the summary and the table instead. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events -->
	<div
		class="plot"
		role="group"
		tabindex="0"
		aria-label={label}
		aria-describedby="{uid}-hint"
		onkeydown={keydown}
		onpointermove={(event) => {
			hovered = rowAt(event.target);
			cursor = dayAt(event);
		}}
		onpointerleave={pointerleave}
		onclick={(event) => pick(rowAt(event.target))}
	>
		<svg aria-hidden="true" width="100%" {height}>
			<TimeAxis ticks={scale.ticks} top={AXIS} {bottom} />

			{#each rows as row, index (row.id)}
				{@const y = AXIS + index * ROW + ROW / 2}
				{@const place = labelPlace(row)}
				{@const end = scale.x(lastDay(row))}
				<g class="row" class:active={row.id === active}>
					<rect class="hit" data-row={row.id} x="0" width="100%" y={y - ROW / 2} height={ROW} />
					{#each row.segments as segment, segmentIndex (segmentIndex)}
						{@render mark(segment.style, scale.x(segment.from), scale.x(segment.to), y)}
					{/each}
					{#each row.segments as segment, segmentIndex (segmentIndex)}
						<circle class="station" cx="{scale.x(segment.from)}%" cy={y} r="3.5" />
					{/each}
					<line class="terminus" x1="{end}%" x2="{end}%" y1={y - 6} y2={y + 6} />
					<text x="{place.x}%" dx={place.dx} {y} text-anchor={place.anchor} dominant-baseline="central"
						>{row.label}</text
					>
				</g>
			{/each}

			<line class="marker" x1="{scale.x(marker)}%" x2="{scale.x(marker)}%" y1={AXIS - 4} y2={bottom + 4} />
			{#if at !== marker}
				<line class="cursor" x1="{scale.x(at)}%" x2="{scale.x(at)}%" y1={AXIS - 4} y2={bottom + 4} />
			{/if}
			<text class="day" x="{scale.x(at)}%" y={bottom + 20} text-anchor={anchorAt(scale.x(at))}>{day(at)}</text>
		</svg>
	</div>
	<p class="sr-only" aria-live="polite">{spoken}</p>
</div>

<style>
	/* The key reads like the facts line: small, soft, wrapping as a run of short items. */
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

	.hint {
		margin-bottom: var(--gap-tight);
	}

	/* Vertical swipes still scroll the page on a phone; sideways ones scrub through time. */
	.plot {
		touch-action: pan-y;
		cursor: pointer;
	}

	svg {
		display: block;
		overflow: visible;
		font-size: var(--text-small);
	}

	.hit {
		fill: transparent;
	}

	.thin,
	.dotted {
		stroke: var(--ink);
		stroke-width: 2;
	}

	.dotted {
		stroke-dasharray: 0.1 4;
		stroke-linecap: round;
	}

	.thick {
		fill: var(--ink);
	}

	.hollow {
		fill: var(--paper);
		stroke: var(--ink);
		stroke-width: 1;
	}

	.station {
		fill: var(--paper);
		stroke: var(--ink);
		stroke-width: 1.5;
	}

	.terminus,
	.marker {
		stroke: var(--ink);
		stroke-width: 1.5;
	}

	.cursor {
		stroke: var(--ink);
		stroke-width: 1;
		stroke-dasharray: 3 3;
	}

	/* A paper halo, so gridlines and the day's rule never run through a label. */
	text {
		fill: var(--ink-soft);
		paint-order: stroke;
		stroke: var(--paper);
		stroke-width: 4px;
		stroke-linejoin: round;
	}

	.day {
		fill: var(--ink);
		font-variant-numeric: tabular-nums;
	}

	/* The line being read: its name in ink and underlined, like a link, and its stations filled. */
	.active text {
		fill: var(--ink);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.active .station {
		fill: var(--ink);
	}
</style>
