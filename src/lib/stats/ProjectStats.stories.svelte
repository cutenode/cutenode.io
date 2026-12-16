<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import type { MetricState, ProjectStats as Stats } from './client.ts';
	import {
		envelope,
		failed,
		HEALTH,
		LOADING,
		PROJECT_STATS,
		RELEASE_LINES,
		stale,
		summary,
		UNAVAILABLE,
		unsupported,
		WAITING
	} from './fixtures.ts';
	import ProjectStats from './ProjectStats.svelte';

	const { Story } = defineMeta({ title: 'Stats/ProjectStats', component: ProjectStats, args: { stats: PROJECT_STATS } });

	/** A project with one metric, health, in the given state. */
	const only = (state: MetricState): Stats => ({ status: 'ok', metrics: [{ summary: summary('health', 'stat'), state }] });

	const heading = (canvas: HTMLElement) => within(canvas).queryByRole('heading', { level: 2, name: 'stats' });
</script>

<Story
	name="Every metric"
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(heading(canvasElement)).toBeVisible();
		await expect(view.getAllByRole('heading', { level: 3 }).map((title) => title.textContent)).toEqual([
			'health',
			'backlog',
			'activity',
			'waiting on a review',
			'releases',
			'downloads',
			'docs coverage'
		]);
		// Backlog, activity and downloads have their own panels, so none of them is the generic line per series.
		await expect(canvasElement.querySelectorAll('polyline')).toHaveLength(0);
		await expect(view.getByText('waiting 31 days')).toBeVisible();
	}}
/>

<Story
	name="Enriched metric, no panel of its own"
	args={{
		stats: {
			status: 'ok',
			metrics: [
				{
					summary: summary('release-lines', 'table', { layer: 'enriched', title: 'Node.js release lines' }),
					state: envelope('release-lines', RELEASE_LINES)
				}
			]
		}
	}}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByRole('rowheader', { name: 'v24' })).toBeVisible();
	}}
/>

<Story
	name="A newer version than its panel"
	args={{
		stats: {
			status: 'ok',
			metrics: [{ summary: summary('waiting', 'list', { version: 2 }), state: envelope('waiting', WAITING, { version: 2 }) }]
		}
	}}
	play={async ({ canvasElement }) => {
		// The generic list names each value by its key, where the waiting panel would say "waiting 31 days".
		await expect(within(canvasElement).getByText('age days 31')).toBeVisible();
	}}
/>

<Story
	name="Loading"
	args={{ stats: only(LOADING) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('loading')).toBeVisible();
	}}
/>

<Story
	name="Empty"
	args={{ stats: { status: 'ok', metrics: [] } }}
	play={async ({ canvasElement }) => {
		await expect(heading(canvasElement)).toBeNull();
	}}
/>

<Story
	name="Unsupported"
	args={{ stats: only(unsupported('health', 'repos.get', false)) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("repository details can't be read here yet.")).toBeVisible();
	}}
/>

<Story
	name="Stale"
	args={{ stats: only(stale('health', HEALTH)) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('as of dec 8, 2026, so it may be out of date.')).toBeVisible();
	}}
/>

<Story
	name="Error"
	args={{ stats: only(failed('health')) }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("couldn't load this right now.")).toBeVisible();
	}}
/>

<Story
	name="Unavailable"
	args={{ stats: { status: 'unavailable' } }}
	play={async ({ canvasElement }) => {
		await expect(heading(canvasElement)).toBeNull();
		await expect(canvasElement).toHaveTextContent('');
	}}
/>

<Story
	name="Some metrics unavailable"
	args={{
		stats: {
			status: 'ok',
			metrics: [
				{ summary: summary('health', 'stat'), state: envelope('health', HEALTH) },
				{ summary: summary('releases', 'list'), state: UNAVAILABLE }
			]
		}
	}}
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByRole('heading', { level: 3, name: 'health' })).toBeVisible();
		await expect(view.queryByRole('heading', { level: 3, name: 'releases' })).toBeNull();
		await expect(view.queryByText('not available right now.')).toBeNull();
	}}
/>

<Story
	name="Every metric unavailable"
	args={{ stats: only(UNAVAILABLE) }}
	play={async ({ canvasElement }) => {
		await expect(heading(canvasElement)).toBeNull();
	}}
/>
