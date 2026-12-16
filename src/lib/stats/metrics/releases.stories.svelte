<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import { envelope, failed, HEALTH, LOADING, RELEASES, stale, UNAVAILABLE, unsupported } from '../fixtures.ts';
	import Releases from './releases.svelte';

	const { Story } = defineMeta({
		title: 'Stats/Panels/Releases',
		component: Releases,
		args: { title: 'releases', state: envelope('releases', RELEASES) }
	});

	// A tangled tag: no release page to link to, and no date on the tag.
	const TAG = { items: [{ version: 'v0.3.0', published_at: null, prerelease: false, url: null, source: 'tangled-tag' as const }] };
</script>

<Story
	name="Releases"
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByRole('link', { name: 'v2.0.0' })).toHaveAttribute(
			'href',
			'https://github.com/cutenode/nodevu/releases/tag/v2.0.0'
		);
		await expect(view.getByText('dec 7, 2026')).toBeVisible();
		// Only the release candidate is marked.
		await expect(view.getAllByText('prerelease')).toHaveLength(1);
	}}
/>

<Story
	name="A tag, no link or date"
	args={{ state: envelope('releases', TAG) }}
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByText('v0.3.0')).toBeVisible();
		await expect(view.queryByRole('link', { name: 'v0.3.0' })).toBeNull();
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
	args={{ state: envelope('releases', { items: [] }) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('nothing here yet.')).toBeVisible();
	}}
/>

<Story
	name="Unsupported"
	args={{ state: unsupported('releases', 'releases.list', 'not_applicable') }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('this forge has no releases.')).toBeVisible();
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
	name="Data of another shape"
	args={{ state: envelope('releases', null, { data: HEALTH }) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("couldn't load this right now.")).toBeVisible();
	}}
/>
