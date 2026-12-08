<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import TimeAxis from './TimeAxis.svelte';
	import { timeScale } from './scale.ts';

	const { Story } = defineMeta({ title: 'Chart kit/TimeAxis' });

	const NINETEEN_YEARS = timeScale(['2012-06-25', '2030-04-30']);
	const SIX_YEARS = timeScale(['2020-02-01', '2025-06-01'], 2);
</script>

<!-- Inside a chart's own svg; these stories give it one, the height of a short plot. -->
<Story
	name="Nineteen years, every fifth labelled"
	asChild
	play={async ({ canvasElement }) => {
		const labels = [...canvasElement.querySelectorAll('text')].map((text) => text.textContent);

		await expect(labels).toEqual(['2015', '2020', '2025', '2030']);
		await expect(canvasElement.querySelectorAll('line')).toHaveLength(20);
	}}
>
	<svg aria-hidden="true" width="100%" height="120"><TimeAxis ticks={NINETEEN_YEARS.ticks} top={32} bottom={112} /></svg>
</Story>

<Story
	name="Six years, both ends labelled"
	asChild
	play={async ({ canvasElement }) => {
		const anchors = [...canvasElement.querySelectorAll('text')].map((text) => text.getAttribute('text-anchor'));

		await expect(anchors).toEqual(['start', 'middle', 'middle', 'end']);
	}}
>
	<svg aria-hidden="true" width="100%" height="120"><TimeAxis ticks={SIX_YEARS.ticks} top={32} bottom={112} /></svg>
</Story>
