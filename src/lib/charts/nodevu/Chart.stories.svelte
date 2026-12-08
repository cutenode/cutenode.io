<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { goto, link } from '@storybook/sveltekit/navigation.mock';
	import { expect, userEvent, waitFor, within } from 'storybook/test';
	import Chart from './Chart.svelte';
	import { ALL_ENDED, EMPTY, LATEST, TWO_LINES } from './fixtures.ts';

	const { Story } = defineMeta({ title: 'Charts/nodevu release lines', component: Chart, args: { data: LATEST } });

	// The detail the panel is showing: the one visible item among every line's.
	const shownDetail = (root: HTMLElement) =>
		[...root.querySelectorAll<HTMLElement>('.detail')].find((detail) => getComputedStyle(detail).visibility === 'visible');
</script>

<Story
	name="Every line, Dec 7, 2026"
	play={async ({ canvasElement }) => {
		const chart = within(canvasElement);

		await expect(chart.getByRole('heading', { level: 2, name: 'release lines' })).toBeVisible();
		await expect(chart.getByText(/v26 Lithium is in active LTS/, { selector: 'figcaption' })).toBeVisible();
		await expect(chart.getByRole('group', { name: 'Node.js release lines, 2012 to 2031' })).toBeVisible();
		await expect(canvasElement.querySelectorAll('[data-row]')).toHaveLength(27);
		// The active LTS line leads the panel.
		await expect(shownDetail(canvasElement)?.id).toBe('v26');
		await expect(shownDetail(canvasElement)).toHaveTextContent('active LTS until oct 20, 2027 (317 days)');
		await expect(chart.getByRole('list', { name: 'key' })).toHaveTextContent(/alpha/);
	}}
/>

<Story
	name="Pointing and clicking"
	play={async ({ canvasElement }) => {
		const v20 = canvasElement.querySelector('[data-row="v20"]');

		if (!v20) throw new Error('no v20 row');
		await userEvent.hover(v20);
		await expect(shownDetail(canvasElement)?.id).toBe('v20');
		await userEvent.click(v20);
		// Picking a line puts it in the address, so the view can be shared.
		await expect(goto).toHaveBeenCalledWith('#v20', { shallow: true, replace: true });
		await userEvent.unhover(v20);
		// Clicked, so it stays once the pointer leaves.
		await expect(shownDetail(canvasElement)?.id).toBe('v20');
	}}
/>

<Story
	name="Keys pick a line and move through time"
	play={async ({ canvasElement }) => {
		const chart = within(canvasElement);

		chart.getByRole('group', { name: /Node.js release lines/ }).focus();
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await expect(shownDetail(canvasElement)?.id).toBe('v24');
		await userEvent.keyboard('{PageDown}');
		await expect(shownDetail(canvasElement)).toHaveTextContent('maintenance LTS until apr 30, 2028 (145 days)');
		await expect(canvasElement.querySelector('[aria-live]')).toHaveTextContent(
			'v24 Krypton on dec 7, 2027: maintenance LTS until apr 30, 2028 (145 days)'
		);
	}}
/>

<Story
	name="Opened from a #v22 link"
	play={async ({ canvasElement }) => {
		location.hash = 'v22';
		await waitFor(() => expect(shownDetail(canvasElement)?.id).toBe('v22'));
		await expect(shownDetail(canvasElement)).toHaveTextContent('maintenance LTS until apr 30, 2027 (144 days)');

		const v22Link = within(canvasElement).getByRole('link', { name: 'link to v22' });

		await expect(v22Link).toHaveAttribute('href', '#v22');
		await userEvent.click(v22Link);
		await expect(link).toHaveBeenCalledWith('#v22', expect.anything());
		history.replaceState(null, '', location.pathname + location.search);
	}}
/>

<Story
	name="Long after every line ended"
	args={{ data: ALL_ENDED }}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText(/no line is supported. 27 lines have/, { selector: 'figcaption' })).toBeVisible();
	}}
/>

<Story name="Two lines" args={{ data: TWO_LINES }} />

<Story
	name="No data"
	args={{ data: EMPTY }}
	play={async ({ canvasElement }) => {
		const chart = within(canvasElement);

		await expect(chart.getByText(/no release data in this build/)).toBeVisible();
		await expect(chart.getByRole('link', { name: 'nodejs/Release' })).toBeVisible();
	}}
/>
