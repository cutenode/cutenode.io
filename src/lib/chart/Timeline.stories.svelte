<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, fn, userEvent, within } from 'storybook/test';
	import Timeline from './Timeline.svelte';
	import { LEGEND, MARKER, ROWS, SCALE } from './fixtures.ts';

	const { Story } = defineMeta({
		title: 'Chart kit/Timeline',
		component: Timeline,
		args: {
			rows: ROWS,
			scale: SCALE,
			marker: MARKER,
			markerLabel: 'as of jan 15, 2025',
			label: 'three tracks, 2020 to 2026',
			legend: LEGEND,
			selected: 'beta',
			onselect: fn(),
			describe: (row, on) => `${row.label} on ${on}`
		}
	});
</script>

<Story
	name="Three tracks"
	play={async ({ canvasElement }) => {
		const chart = within(canvasElement);

		await expect(chart.getByRole('group', { name: 'three tracks, 2020 to 2026' })).toBeVisible();
		await expect(chart.getByRole('list', { name: 'key' })).toHaveTextContent(/thin.*thick.*hollow.*dotted.*as of/);
		// Late tracks are labelled before they start, early ones after they end.
		const anchors = [...canvasElement.querySelectorAll('.row text')].map((text) => text.getAttribute('text-anchor'));
		await expect(anchors).toEqual(['end', 'end', 'start']);
	}}
/>

<Story name="Nothing selected" args={{ selected: undefined }} />

<Story
	name="Scrubbed back a year"
	play={async ({ canvasElement }) => {
		const chart = within(canvasElement);

		chart.getByRole('group', { name: 'three tracks, 2020 to 2026' }).focus();
		await userEvent.keyboard('{PageUp}');
		await expect(canvasElement.querySelector('.day')).toHaveTextContent('jan 15, 2024');
		await expect(canvasElement.querySelector('.cursor')).not.toBeNull();
	}}
/>

<Story name="One track" args={{ rows: ROWS.slice(2), selected: 'alpha' }} />
