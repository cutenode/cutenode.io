import type { Component } from 'svelte';
import type { PageLoad } from './$types';

// Each chart's drawing, loaded only on its own project's page. Each takes the data its data.server.ts returns.
const charts = new Map(
	Object.entries(
		import.meta.glob<Component<{ data: unknown }>>('/src/lib/charts/*/Chart.svelte', { import: 'default' })
	)
);

export const load = (async ({ data: { project, chartData, stats } }) => {
	const loadChart = charts.get(`/src/lib/charts/${project.slug}/Chart.svelte`);

	return { project, stats, chart: loadChart && { Component: await loadChart(), data: chartData } };
}) satisfies PageLoad;
