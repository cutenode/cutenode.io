import { describe, expect, it } from 'vitest';
import { summary } from './fixtures.ts';
import ListView from './ListView.svelte';
import Waiting from './metrics/waiting.svelte';
import { panelFor } from './panels.ts';
import StatView from './StatView.svelte';
import TableView from './TableView.svelte';
import TimeseriesView from './TimeseriesView.svelte';

describe('panelFor', () => {
	it("draws a metric with its own panel when the panel handles the data's version", () => {
		expect(panelFor(summary('waiting', 'list'))).toBe(Waiting);
	});

	it('falls back to the generic view for a version the panel was not written for', () => {
		expect(panelFor(summary('waiting', 'list', { version: 2 }))).toBe(ListView);
	});

	it('draws a metric with no panel of its own with the view the API names', () => {
		expect(panelFor(summary('health', 'stat'))).toBe(StatView);
		expect(panelFor(summary('release-lines', 'table'))).toBe(TableView);
		expect(panelFor(summary('test-coverage', 'timeseries'))).toBe(TimeseriesView);
		expect(panelFor({ ...summary('health', 'list'), id: 'trending' })).toBe(ListView);
	});
});
