<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import DailyBars, { type BarStack } from './DailyBars.svelte';

	const days = (count: number) =>
		Array.from({ length: count }, (_, index) => new Date(Date.UTC(2026, 8, 16 + index)).toISOString().slice(0, 10));

	const stack = (label: string, tone: BarStack['tone'], count: number, at: (index: number) => number): BarStack => ({
		label,
		tone,
		values: Array.from({ length: count }, (_, index) => at(index))
	});

	const QUARTER = days(90);
	const AGES: BarStack[] = [
		stack('over 90 days', 'ink', 90, (index) => 2 + Math.floor(index / 30)),
		stack('30 to 90 days', 'soft', 90, (index) => (index % 20 < 10 ? 3 : 1)),
		stack('7 to 30 days', 'hatch', 90, (index) => index % 4),
		stack('under 7 days', 'hollow', 90, (index) => (index % 7 === 0 ? 3 : 1))
	];

	const { Story } = defineMeta({
		title: 'Charts/DailyBars',
		component: DailyBars,
		args: { label: 'issues, up to 13 open', days: QUARTER, up: AGES }
	});
</script>

<Story
	name="Ninety days, four fills"
	play={async ({ canvasElement }) => {
		const view = within(canvasElement);

		await expect(view.getByText('issues, up to 13 open')).toBeVisible();
		await expect(within(view.getByRole('list', { name: 'key' })).getAllByRole('listitem')).toHaveLength(4);
		await expect(view.getByText('sep 16, 2026')).toBeVisible();
		await expect(view.getByText('dec 14, 2026')).toBeVisible();
		// The tallest day, nov 18 (4 + 3 + 3 + 3), fills the plot to the top; every other day is shorter.
		const plot = canvasElement.querySelector<HTMLElement>('.up');
		const heights = [...(plot?.children ?? [])].map((column) =>
			[...column.children].reduce((sum, segment) => sum + segment.getBoundingClientRect().height, 0)
		);

		await expect(heights[63]).toBeCloseTo(plot?.clientHeight ?? 0, 0);
		await expect(Math.max(...heights)).toBe(heights[63]);
	}}
/>

<Story
	name="Above and below the line"
	args={{
		label: 'opened above the line, closed below it',
		days: days(7),
		up: [stack('issues', 'ink', 7, (index) => index % 3), stack('pull requests', 'soft', 7, () => 1)],
		down: [stack('issues', 'ink', 7, () => 1), stack('pull requests', 'soft', 7, (index) => index % 2)]
	}}
	play={async ({ canvasElement }) => {
		const up = canvasElement.querySelector('.up');
		const down = canvasElement.querySelector('.down');

		// Peaks of 3 above and 2 below, so the baseline sits three fifths down the plot.
		await expect(Math.round(((up?.clientHeight ?? 0) / ((up?.clientHeight ?? 0) + (down?.clientHeight ?? 0))) * 100)).toBe(
			60
		);
		await expect(within(within(canvasElement).getByRole('list', { name: 'key' })).getAllByRole('listitem')).toHaveLength(2);
	}}
/>

<Story
	name="Without a key"
	args={{ key: false }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).queryByRole('list', { name: 'key' })).toBeNull();
	}}
/>

<Story
	name="Nothing on any day"
	args={{ label: 'up to 0 a day', days: days(7), up: [stack('downloads', 'ink', 7, () => 0)] }}
	play={async ({ canvasElement }) => {
		await expect(canvasElement.querySelectorAll('.day > span')).toHaveLength(0);
	}}
/>
