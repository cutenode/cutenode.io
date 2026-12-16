<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, userEvent, within } from 'storybook/test';
	import { ACTIVITY, DOWNLOADS, envelope, failed, LOADING, stale, UNAVAILABLE, unsupported } from '../fixtures.ts';
	import Activity from './activity.svelte';

	const { Story } = defineMeta({
		title: 'Stats/Panels/Activity',
		component: Activity,
		args: { title: 'activity', state: envelope('activity', ACTIVITY) }
	});
</script>

<Story
	name="Opened and closed"
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByText('over 30 days: 53 opened, 32 closed, 20 of them merged.')).toBeVisible();
		await expect(view.getByText('opened above the line, up to 5 a day, and closed below it, up to 3')).toBeVisible();
		// Issues and pull requests each have one fill, above the line and below it.
		await expect(within(view.getByRole('list', { name: 'key' })).getAllByRole('listitem')).toHaveLength(2);
		await userEvent.click(view.getByText('every day as a table'));
		await expect(view.getByRole('columnheader', { name: 'closed unmerged' })).toBeVisible();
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
	args={{ state: envelope('activity', { ...ACTIVITY, daily: [] }) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('nothing here yet.')).toBeVisible();
	}}
/>

<Story
	name="Unsupported"
	args={{ state: unsupported('activity', 'threads.list', 'not_applicable') }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('this forge has no issues and pull requests.')).toBeVisible();
	}}
/>

<Story
	name="Stale"
	args={{ state: stale('activity', ACTIVITY) }}
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByText(/^over 30 days/)).toBeVisible();
		await expect(view.getByText('as of dec 8, 2026, so it may be out of date.')).toBeVisible();
	}}
/>

<Story
	name="Error"
	args={{ state: failed('activity') }}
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
	args={{ state: envelope('activity', null, { data: DOWNLOADS }) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("couldn't load this right now.")).toBeVisible();
	}}
/>
