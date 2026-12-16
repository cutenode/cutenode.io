<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import TableView from './TableView.svelte';
	import { envelope, failed, HEALTH, LOADING, RELEASE_LINES, stale, UNAVAILABLE, unsupported } from './fixtures.ts';

	const { Story } = defineMeta({
		title: 'Stats/TableView',
		component: TableView,
		args: { title: 'Node.js release lines', state: envelope('release-lines', RELEASE_LINES) }
	});
</script>

<Story
	name="Release lines"
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByRole('heading', { level: 3, name: 'Node.js release lines' })).toBeVisible();
		await expect(view.getByRole('columnheader', { name: 'Codename' })).toBeVisible();
		await expect(view.getByRole('rowheader', { name: 'v24' })).toBeVisible();
		await expect(view.getByRole('cell', { name: 'apr 30, 2028' })).toBeVisible();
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
	args={{ state: envelope('release-lines', { ...RELEASE_LINES, rows: [] }) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('nothing here yet.')).toBeVisible();
		await expect(within(canvasElement).queryByRole('table')).toBeNull();
	}}
/>

<Story
	name="Unsupported"
	args={{ state: unsupported('release-lines', 'releases.list', 'not_applicable') }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('this forge has no releases.')).toBeVisible();
	}}
/>

<Story
	name="Stale"
	args={{ state: stale('release-lines', RELEASE_LINES) }}
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByRole('rowheader', { name: 'v22' })).toBeVisible();
		await expect(view.getByText('as of dec 8, 2026, so it may be out of date.')).toBeVisible();
	}}
/>

<Story
	name="Error"
	args={{ state: failed('release-lines') }}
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
	name="Data that isn't a table"
	args={{ title: 'health', state: envelope('health', HEALTH) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("couldn't load this right now.")).toBeVisible();
	}}
/>
