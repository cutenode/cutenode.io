<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import StatView from './StatView.svelte';
	import {
		BACKLOG,
		DOCS_COVERAGE,
		envelope,
		failed,
		HEALTH,
		LOADING,
		NO_DOCS_COVERAGE,
		stale,
		UNAVAILABLE,
		unsupported
	} from './fixtures.ts';

	const { Story } = defineMeta({
		title: 'Stats/StatView',
		component: StatView,
		args: { title: 'health', state: envelope('health', HEALTH) }
	});
</script>

<Story
	name="Health"
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByRole('heading', { level: 3, name: 'health' })).toBeVisible();
		await expect(view.getByText('open issues').nextElementSibling).toHaveTextContent('4');
		await expect(view.getByText('pushed at').nextElementSibling).toHaveTextContent('dec 14, 2026');
		await expect(view.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/cutenode/nodevu');
	}}
/>

<Story
	name="Docs coverage"
	args={{ title: 'docs coverage', state: envelope('docs-coverage', DOCS_COVERAGE) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('percent').nextElementSibling).toHaveTextContent('96.4');
	}}
/>

<Story
	name="Loading"
	args={{ state: LOADING }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByRole('region', { name: 'health' })).toHaveAttribute('aria-busy', 'true');
		await expect(within(canvasElement).getByText('loading')).toBeVisible();
	}}
/>

<Story
	name="Empty"
	args={{ title: 'docs coverage', state: envelope('docs-coverage', NO_DOCS_COVERAGE) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('nothing here yet.')).toBeVisible();
	}}
/>

<Story
	name="Unsupported"
	args={{ title: 'docs coverage', state: unsupported('docs-coverage', 'contents.getFile', false) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("files can't be read here yet.")).toBeVisible();
	}}
/>

<Story
	name="Stale"
	args={{ state: stale('health', HEALTH) }}
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByText('stars').nextElementSibling).toHaveTextContent('112');
		await expect(view.getByText('as of dec 8, 2026, so it may be out of date.')).toBeVisible();
	}}
/>

<Story
	name="Error"
	args={{ state: failed('health') }}
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByText("couldn't load this right now.")).toBeVisible();
		await expect(view.getByRole('link', { name: 'GitHub' })).toBeVisible();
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
	name="Data that isn't a stat"
	args={{ title: 'backlog', state: envelope('backlog', BACKLOG) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("couldn't load this right now.")).toBeVisible();
	}}
/>
