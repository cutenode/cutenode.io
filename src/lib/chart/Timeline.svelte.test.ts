import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import Timeline from './Timeline.svelte';
import { LEGEND, MARKER, ROWS, SCALE } from './fixtures.ts';

// The chart with a recorder for what gets picked, so each test reads back the picks and what the plot says.
const setup = async (selected?: string) => {
	const picked: string[] = [];
	const screen = await render(Timeline, {
		rows: ROWS,
		scale: SCALE,
		marker: MARKER,
		markerLabel: 'as of jan 15, 2025',
		label: 'tracks',
		legend: LEGEND,
		selected,
		onselect: (id: string) => picked.push(id),
		describe: (row, on) => `${row.label} on ${on}`
	});
	const plot = page.getByRole('group', { name: 'tracks' });
	const day = () => screen.container.querySelector('.day')?.textContent;
	const spoken = () => screen.container.querySelector('[aria-live]')?.textContent;

	plot.element().focus();

	return { picked, plot, day, spoken, container: screen.container };
};

describe('Timeline', () => {
	it('picks the rows above and below the selected one with the arrow keys', async () => {
		const { picked, spoken } = await setup('beta');

		await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}');
		expect(picked).toEqual(['alpha', 'alpha', 'gamma']);
		// The selection comes from the page, which kept "beta", so the reading is beta's on the marker's day.
		expect(spoken()).toBe(`beta on ${MARKER}`);
	});

	it('starts from the top when nothing is selected', async () => {
		const { picked } = await setup();

		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{ArrowUp}');
		expect(picked).toEqual(['gamma', 'gamma']);
	});

	it('scrubs through time by month, by year, and to either end, and Escape comes back', async () => {
		const { day } = await setup('beta');

		await userEvent.keyboard('{ArrowLeft}');
		expect(day()).toBe('dec 15, 2024');
		await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
		expect(day()).toBe('dec 15, 2025');
		await userEvent.keyboard('{ArrowRight}{PageDown}');
		expect(day()).toBe('jan 1, 2027');
		await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}{Home}');
		expect(day()).toBe('jan 1, 2020');
		await userEvent.keyboard('{End}');
		expect(day()).toBe('jan 1, 2027');
		await userEvent.keyboard('{Escape}');
		expect(day()).toBe('jan 15, 2025');
	});

	it('ignores keys it has no use for', async () => {
		const { day, spoken } = await setup('beta');

		await userEvent.keyboard('a');
		expect(day()).toBe('jan 15, 2025');
		expect(spoken()).toBe('');
	});

	it('follows the pointer, picks the row clicked, and lets go when the mouse leaves', async () => {
		const { picked, container, day } = await setup('beta');
		const alpha = page.elementLocator(container.querySelector('[data-row="alpha"]') ?? container);

		await userEvent.hover(alpha, { position: { x: 0, y: 4 } });
		expect(container.querySelector('.active text')?.textContent).toBe('alpha');
		expect(day()).toBe('jan 1, 2020');
		await userEvent.click(alpha, { position: { x: 0, y: 4 } });
		expect(picked).toEqual(['alpha']);
		await userEvent.unhover(alpha);
		expect(container.querySelector('.active text')?.textContent).toBe('beta');
		expect(day()).toBe('jan 15, 2025');
	});
});
