import { error } from '@sveltejs/kit';
import { loadProjects } from '#lib/server/projects.ts';
import { loadProjectStats } from '#lib/stats/client.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

/**
 * A project's chart is a folder in src/lib/charts named for its slug, so adding one adds files, not lines here. Its
 * data.server.ts reads the chart's data at build; +page.ts loads the drawing. When the chart draws one of the stats
 * API's metrics, `metric` names it, and the chart stands in for that metric's panel.
 */
type ChartData = { load: () => unknown; metric?: string };

const chartData = new Map(Object.entries(import.meta.glob<ChartData>('/src/lib/charts/*/data.server.ts')));

export const entries: EntryGenerator = async () => (await loadProjects()).map(({ slug }) => ({ slug }));

export const load = (async ({ params }) => {
	const project = (await loadProjects()).find(({ slug }) => slug === params.slug);

	if (!project) error(404, 'Not found');

	const [chart, stats] = await Promise.all([
		chartData.get(`/src/lib/charts/${project.slug}/data.server.ts`)?.(),
		loadProjectStats(project.slug)
	]);

	return {
		project,
		chartData: chart?.load(),
		stats:
			stats.status === 'ok' && chart?.metric
				? { ...stats, metrics: stats.metrics.filter(({ summary }) => summary.id !== chart.metric) }
				: stats
	};
}) satisfies PageServerLoad;
