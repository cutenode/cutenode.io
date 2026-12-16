<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, userEvent, within } from 'storybook/test';
	import { BACKLOG, DOWNLOADS, envelope, failed, LOADING, stale, UNAVAILABLE, unsupported } from '../fixtures.ts';
	import Backlog from './backlog.svelte';

	const { Story } = defineMeta({
		title: 'Stats/Panels/Backlog',
		component: Backlog,
		args: { title: 'backlog', state: envelope('backlog', BACKLOG) }
	});
</script>

<Story
	name="Open by age"
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(
			view.getByText('on dec 14, 2026, 5 issues and 4 pull requests were open, 3 for over 90 days.')
		).toBeVisible();
		await expect(view.getByText('issues, up to 6 open')).toBeVisible();
		await expect(view.getByText('pull requests, up to 5 open')).toBeVisible();
		// One key for both charts.
		await expect(view.getAllByRole('list', { name: 'key' })).toHaveLength(1);
		await userEvent.click(view.getByText('every day as a table'));
		await expect(view.getByRole('columnheader', { name: 'pull requests over 90 days' })).toBeVisible();
		await expect(view.getByRole('rowheader', { name: 'dec 14, 2026' })).toBeVisible();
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
	args={{ state: envelope('backlog', { ...BACKLOG, samples: [] }) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('nothing here yet.')).toBeVisible();
	}}
/>

<Story
	name="Unsupported"
	args={{ state: unsupported('backlog', 'threads.list', 'not_applicable') }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('this forge has no issues and pull requests.')).toBeVisible();
	}}
/>

<Story
	name="Stale"
	args={{ state: stale('backlog', BACKLOG) }}
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByText(/^on dec 14, 2026/)).toBeVisible();
		await expect(view.getByText('as of dec 8, 2026, so it may be out of date.')).toBeVisible();
	}}
/>

<Story
	name="Error"
	args={{ state: failed('backlog') }}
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
	args={{ state: envelope('backlog', null, { data: DOWNLOADS }) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("couldn't load this right now.")).toBeVisible();
	}}
/>
