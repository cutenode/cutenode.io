<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, userEvent, within } from 'storybook/test';
	import { DOWNLOADS, envelope, failed, HEALTH, LOADING, stale, UNAVAILABLE, unsupported } from '../fixtures.ts';
	import Downloads from './downloads.svelte';

	const { Story } = defineMeta({
		title: 'Stats/Panels/Downloads',
		component: Downloads,
		args: { title: 'downloads', state: envelope('downloads', DOWNLOADS) }
	});
</script>

<Story
	name="A month on npm"
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(
			view.getByText('1,285 downloads of @nodevu/core from npm over 30 days, and 41,233 in all.')
		).toBeVisible();
		await expect(view.getByText('up to 64 a day')).toBeVisible();
		// One fill needs no key.
		await expect(view.queryByRole('list', { name: 'key' })).toBeNull();
		await userEvent.click(view.getByText('every day as a table'));
		await expect(view.getByRole('columnheader', { name: 'downloads' })).toBeVisible();
	}}
/>

<Story
	name="One day on crates.io"
	args={{
		state: envelope('downloads', { registry: 'crates', package: 'tsdocrs', daily: [{ day: '2026-12-14', total: 1 }], total: 1 })
	}}
	play={async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getByText('1 download of tsdocrs from crates.io over 1 day, and 1 in all.')
		).toBeVisible();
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
	args={{ state: envelope('downloads', { ...DOWNLOADS, daily: [] }) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('nothing here yet.')).toBeVisible();
	}}
/>

<Story
	name="Unsupported"
	args={{ state: unsupported('downloads', 'packages.downloads', false) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("packages downloads can't be read here yet.")).toBeVisible();
	}}
/>

<Story
	name="Stale"
	args={{ state: stale('downloads', DOWNLOADS) }}
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByText(/^1,285 downloads/)).toBeVisible();
		await expect(view.getByText('as of dec 8, 2026, so it may be out of date.')).toBeVisible();
	}}
/>

<Story
	name="Error"
	args={{ state: failed('downloads') }}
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
	name="Data of another shape"
	args={{ state: envelope('downloads', null, { data: HEALTH }) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("couldn't load this right now.")).toBeVisible();
	}}
/>
