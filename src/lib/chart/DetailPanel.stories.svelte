<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, within } from 'storybook/test';
	import DetailPanel from './DetailPanel.svelte';

	const { Story } = defineMeta({ title: 'Chart kit/DetailPanel' });

	// Details of different lengths, so the panel's height comes from the longest.
	const ITEMS = [
		{ id: 'short', title: 'short', body: 'one line.' },
		{
			id: 'long',
			title: 'long',
			body: 'a longer detail that wraps at phone width, and sets how tall the panel is for every item in it.'
		}
	];
</script>

{#snippet detail(item: (typeof ITEMS)[number])}
	<p>{item.title}</p>
	<p class="muted">{item.body}</p>
{/snippet}

<Story
	name="Shows one item"
	asChild
	play={async ({ canvasElement }) => {
		const panel = within(canvasElement);

		await expect(panel.getByText('short')).toBeVisible();
		await expect(panel.getByText('long')).not.toBeVisible();
		// Every item stays in the page, so a #long link has somewhere to land.
		await expect(canvasElement.querySelector('#long')).not.toBeNull();
	}}
>
	<DetailPanel items={ITEMS} shown="short" children={detail} />
</Story>

<Story
	name="Shows nothing"
	asChild
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('short')).not.toBeVisible();
	}}
>
	<DetailPanel items={ITEMS} children={detail} />
</Story>
