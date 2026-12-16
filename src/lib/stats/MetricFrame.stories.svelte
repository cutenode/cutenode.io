<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import MetricFrame from './MetricFrame.svelte';
	import StatView from './StatView.svelte';
	import { envelope, HEALTH, unsupported } from './fixtures.ts';

	// The frame every view shares. Each view's own stories cover the states; these cover what the frame adds.
	const { Story } = defineMeta({ title: 'Stats/MetricFrame' });

	const NOTED = envelope('health', HEALTH, {
		notes: ['open counts are estimated on this forge.'],
		sources: [
			{ label: 'GitHub', url: 'https://github.com/cutenode/nodevu' },
			{ label: 'npm', url: 'https://www.npmjs.com/package/@nodevu/core' }
		]
	});

	// The client refuses this, so it only reaches a view that's handed an envelope from somewhere else.
	const SCRIPT_SOURCE = envelope('health', HEALTH, {
		sources: [
			{ label: 'GitHub', url: 'javascript:alert(document.domain)' },
			{ label: 'npm', url: 'https://www.npmjs.com/package/@nodevu/core' }
		]
	});
</script>

<Story
	name="Notes and several sources"
	asChild
	play={async ({ canvasElement }) => {
		const frame = within(canvasElement);

		await expect(frame.getByText('open counts are estimated on this forge.')).toBeVisible();
		await expect(frame.getByText(/^from/)).toHaveTextContent('from GitHub, npm');
		await expect(frame.getByText('the data')).toBeVisible();
	}}
>
	<MetricFrame title="health" state={NOTED} model={(data) => data} isEmpty={() => false}>
		{#snippet children()}<p>the data</p>{/snippet}
	</MetricFrame>
</Story>

<Story
	name="A source that isn't a web link"
	asChild
	play={async ({ canvasElement }) => {
		const frame = within(canvasElement);

		await expect(frame.getByText(/^from/)).toHaveTextContent('from GitHub, npm');
		await expect(frame.getByRole('link', { name: 'npm' })).toBeVisible();
		await expect(frame.queryByRole('link', { name: 'GitHub' })).toBeNull();
	}}
>
	<MetricFrame title="health" state={SCRIPT_SOURCE} model={(data) => data} isEmpty={() => false}>
		{#snippet children()}<p>the data</p>{/snippet}
	</MetricFrame>
</Story>

<Story
	name="Unsupported, an operation with no plain name"
	asChild
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('this forge has no ci runs.')).toBeVisible();
	}}
>
	<MetricFrame
		title="ci"
		state={unsupported('health', 'ci.runs', 'not_applicable')}
		model={(data) => data}
		isEmpty={() => false}
	>
		{#snippet children()}<p>never shown</p>{/snippet}
	</MetricFrame>
</Story>

<Story
	name="Metrics stacked"
	asChild
	play={async ({ canvasElement }) => {
		const [first, second] = canvasElement.querySelectorAll('section');
		const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

		// A section gap (3rem) between them.
		await expect(second.getBoundingClientRect().top - first.getBoundingClientRect().bottom).toBe(3 * rem);
	}}
>
	<StatView title="health" state={envelope('health', HEALTH)} />
	<StatView title="health, again" state={envelope('health', HEALTH)} />
</Story>
