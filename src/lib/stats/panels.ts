import type { Component } from 'svelte';
import type { MetricState, MetricSummary } from './client.ts';
import ListView from './ListView.svelte';
import StatView from './StatView.svelte';
import TableView from './TableView.svelte';
import TimeseriesView from './TimeseriesView.svelte';

export type PanelProps = { title: string; state: MetricState };

type CustomPanel = { default: Component<PanelProps>; version: number };

// A metric's own panel is a file named for its id, so adding one adds a file and touches nothing here.
const custom = import.meta.glob<CustomPanel>(['./metrics/*.svelte', '!./metrics/*.stories.svelte'], { eager: true });

const GENERIC: Record<MetricSummary['view'], Component<PanelProps>> = {
	stat: StatView,
	timeseries: TimeseriesView,
	table: TableView,
	list: ListView
};

/**
 * What draws a metric: its own panel when there is one for this version of its data, otherwise the generic view the
 * API names. A version the panel wasn't written for falls back, so a breaking change in the API never breaks a page.
 */
export const panelFor = ({ id, version, view }: MetricSummary): Component<PanelProps> => {
	const own = custom[`./metrics/${id}.svelte`];

	return own?.version === version ? own.default : GENERIC[view];
};
