<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import { envelope, failed, HEALTH, LOADING, stale, UNAVAILABLE, unsupported, WAITING } from '../fixtures.ts';
	import Waiting from './waiting.svelte';

	const { Story } = defineMeta({
		title: 'Stats/Panels/Waiting',
		component: Waiting,
		args: { title: 'waiting on a review', state: envelope('waiting', WAITING) }
	});

	// A pull request someone has answered, from an author the forge doesn't name, with a link that isn't a web link.
	const ANSWERED = {
		items: [
			...WAITING.items,
			{
				number: 158,
				title: 'feat: a --json flag',
				url: 'javascript:alert(document.domain)',
				author: null,
				age_days: 1,
				comments: 2,
				reviews: 1,
				first_maintainer_response_at: '2026-12-14T10:00:00Z'
			}
		]
	};
</script>

<Story
	name="Waiting"
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByRole('link', { name: 'docs: explain the release schedule fields' })).toHaveAttribute(
			'href',
			'https://github.com/cutenode/nodevu/pull/161'
		);
		for (const detail of ['#161', 'by someone', 'waiting 31 days', 'no reply yet']) {
			await expect(view.getByText(detail)).toBeVisible();
		}
	}}
/>

<Story
	name="Answered, not a web link"
	args={{ state: envelope('waiting', ANSWERED) }}
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByText('feat: a --json flag')).toBeVisible();
		await expect(view.queryByRole('link', { name: 'feat: a --json flag' })).toBeNull();
		await expect(view.getByText('waiting 1 day')).toBeVisible();
		await expect(view.getByText('first reply dec 14, 2026')).toBeVisible();
		await expect(view.getAllByText(/^by /)).toHaveLength(1);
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
	args={{ state: envelope('waiting', { items: [] }) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('nothing here yet.')).toBeVisible();
	}}
/>

<Story
	name="Unsupported"
	args={{ state: unsupported('waiting', 'threads.reviews', 'not_applicable') }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('this forge has no reviews.')).toBeVisible();
	}}
/>

<Story
	name="Stale"
	args={{ state: stale('waiting', WAITING) }}
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByText('waiting 31 days')).toBeVisible();
		await expect(view.getByText('as of dec 8, 2026, so it may be out of date.')).toBeVisible();
	}}
/>

<Story
	name="Error"
	args={{ state: failed('waiting') }}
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
	args={{ state: envelope('waiting', null, { data: HEALTH }) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("couldn't load this right now.")).toBeVisible();
	}}
/>
