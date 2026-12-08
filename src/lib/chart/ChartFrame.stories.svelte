<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, within } from 'storybook/test';
	import ChartFrame from './ChartFrame.svelte';

	const { Story } = defineMeta({ title: 'Chart kit/ChartFrame' });

	const TABLE = {
		label: 'every track as a table',
		columns: ['track', 'from', 'to'],
		rows: [
			{ id: 'beta', cells: [{ text: 'beta', href: '#beta' }, 'jun 1, 2022', 'jun 1, 2025'] },
			{ id: 'alpha', cells: ['alpha', 'feb 1, 2020', 'aug 1, 2021'] }
		]
	};
</script>

<Story
	name="Caption, chart and table"
	asChild
	play={async ({ canvasElement }) => {
		const frame = within(canvasElement);

		await expect(frame.getByText(/beta runs until/, { selector: 'figcaption' })).toBeVisible();
		await userEvent.click(frame.getByText('every track as a table'));
		await expect(frame.getByRole('columnheader', { name: 'from' })).toBeVisible();
		await expect(frame.getByRole('rowheader', { name: 'beta' })).toBeVisible();
		await expect(frame.getByRole('link', { name: 'beta' })).toHaveAttribute('href', '#beta');
		await expect(frame.getByRole('cell', { name: 'aug 1, 2021' })).toBeVisible();
	}}
>
	<ChartFrame caption="on jan 15, 2025, beta runs until jun 1, 2025 and alpha has ended." table={TABLE}>
		<p class="muted">the drawing goes here.</p>
	</ChartFrame>
</Story>
