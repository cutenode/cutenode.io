<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import ListView from './ListView.svelte';
	import { envelope, failed, HEALTH, LOADING, RELEASES, stale, UNAVAILABLE, unsupported, WAITING } from './fixtures.ts';

	const { Story } = defineMeta({
		title: 'Stats/ListView',
		component: ListView,
		args: { title: 'releases', state: envelope('releases', RELEASES) }
	});
</script>

<Story
	name="Releases"
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByRole('heading', { level: 3, name: 'releases' })).toBeVisible();
		await expect(view.getByRole('link', { name: 'v2.0.0-rc.1' })).toHaveAttribute(
			'href',
			'https://github.com/cutenode/nodevu/releases/tag/v2.0.0-rc.1'
		);
		await expect(view.getByText('published at dec 7, 2026')).toBeVisible();
	}}
/>

<Story
	name="Waiting pull requests"
	args={{ title: 'waiting on us', state: envelope('waiting', WAITING) }}
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByRole('link', { name: 'docs: explain the release schedule fields' })).toBeVisible();
		await expect(view.getByText('age days 31')).toBeVisible();
	}}
/>

<Story
	name="Items without links"
	args={{ state: envelope('releases', { items: RELEASES.items.map((item) => ({ ...item, url: null })) }) }}
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByText('v2.0.0')).toBeVisible();
		await expect(view.queryByRole('link', { name: 'v2.0.0' })).toBeNull();
	}}
/>

<Story
	name="Loading"
	args={{ state: LOADING }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('loading')).toBeVisible();
	}}
/>

<Story
	name="Empty"
	args={{ title: 'waiting on us', state: envelope('waiting', { items: [] }) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('nothing here yet.')).toBeVisible();
	}}
/>

<Story
	name="Unsupported"
	args={{ state: unsupported('releases', 'releases.list', false) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("releases can't be read here yet.")).toBeVisible();
	}}
/>

<Story
	name="Stale"
	args={{ state: stale('releases', RELEASES) }}
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByRole('link', { name: 'v2.0.0' })).toBeVisible();
		await expect(view.getByText('as of dec 8, 2026, so it may be out of date.')).toBeVisible();
	}}
/>

<Story
	name="Error"
	args={{ state: failed('releases') }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("couldn't load this right now.")).toBeVisible();
	}}
/>

<Story
	name="Unavailable"
	args={{ state: UNAVAILABLE }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('not available right now.')).toBeVisible();
	}}
/>

<Story
	name="Data that isn't a list"
	args={{ title: 'health', state: envelope('health', HEALTH) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("couldn't load this right now.")).toBeVisible();
	}}
/>
