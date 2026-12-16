<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, userEvent, within } from 'storybook/test';
	import TimeseriesView from './TimeseriesView.svelte';
	import { BACKLOG, DOWNLOADS, envelope, failed, HEALTH, LOADING, stale, UNAVAILABLE, unsupported } from './fixtures.ts';

	const { Story } = defineMeta({
		title: 'Stats/TimeseriesView',
		component: TimeseriesView,
		args: { title: 'downloads', state: envelope('downloads', DOWNLOADS) }
	});
</script>

<Story
	name="Downloads"
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByRole('heading', { level: 3, name: 'downloads' })).toBeVisible();
		await expect(view.getByText('30 days, nov 15, 2026 to dec 14, 2026.')).toBeVisible();
		await expect(view.getByText(`latest ${DOWNLOADS.daily.at(-1)?.total}`)).toBeVisible();
		await userEvent.click(view.getByText('every day as a table'));
		await expect(view.getByRole('columnheader', { name: 'total' })).toBeVisible();
		await expect(view.getByRole('rowheader', { name: 'dec 14, 2026' })).toBeVisible();
	}}
/>

<Story
	name="Backlog, nested series"
	args={{ title: 'backlog', state: envelope('backlog', BACKLOG) }}
	play={async ({ canvasElement }) => {
		await expect(canvasElement.querySelectorAll('polyline')).toHaveLength(10);
		await expect(within(canvasElement).getByText('prs gt 90d', { selector: 'span' })).toBeVisible();
	}}
/>

<Story
	name="One day"
	args={{ state: envelope('downloads', { ...DOWNLOADS, daily: DOWNLOADS.daily.slice(-1) }) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('1 day, dec 14, 2026 to dec 14, 2026.')).toBeVisible();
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
	args={{ title: 'backlog', state: unsupported('backlog', 'threads.list', 'not_applicable') }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('this forge has no issues and pull requests.')).toBeVisible();
	}}
/>

<Story
	name="Stale"
	args={{ state: stale('downloads', DOWNLOADS) }}
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByText(/^30 days/)).toBeVisible();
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
	name="Data that isn't a series"
	args={{ title: 'health', state: envelope('health', HEALTH) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("couldn't load this right now.")).toBeVisible();
	}}
/>
