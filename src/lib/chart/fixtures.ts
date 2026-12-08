import { timeScale } from './scale.ts';
import type { LegendEntry, TimelineRow } from './timeline.ts';

/** Three made-up tracks for the chart kit's own stories and tests, one in each segment style and label position. */
export const ROWS: TimelineRow[] = [
	{
		id: 'gamma',
		label: 'gamma',
		segments: [
			{ from: '2024-09-01', to: '2025-03-01', style: 'dotted' },
			{ from: '2025-03-01', to: '2026-02-01', style: 'thick' }
		]
	},
	{
		id: 'beta',
		label: 'beta',
		segments: [
			{ from: '2022-06-01', to: '2023-01-01', style: 'thin' },
			{ from: '2023-01-01', to: '2024-06-01', style: 'thick' },
			{ from: '2024-06-01', to: '2025-06-01', style: 'hollow' }
		]
	},
	{ id: 'alpha', label: 'alpha', segments: [{ from: '2020-02-01', to: '2021-08-01', style: 'thin' }] }
];

export const MARKER = '2025-01-15';

export const SCALE = timeScale(
	[...ROWS.flatMap((row) => row.segments.flatMap(({ from, to }) => [from, to])), MARKER],
	2
);

export const LEGEND: LegendEntry[] = [
	{ style: 'thin', label: 'thin' },
	{ style: 'thick', label: 'thick' },
	{ style: 'hollow', label: 'hollow' },
	{ style: 'dotted', label: 'dotted' }
];
