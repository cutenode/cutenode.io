import { error } from '@sveltejs/kit';
import { loadProjects } from '#lib/server/projects.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

// A project's chart is a folder in src/lib/charts named for its slug, so adding one adds files, not lines here. Its
// data.server.ts reads the chart's data at build; +page.ts loads the drawing.
const chartData = new Map(
	Object.entries(import.meta.glob<() => unknown>('/src/lib/charts/*/data.server.ts', { import: 'load' }))
);

export const entries: EntryGenerator = async () => (await loadProjects()).map(({ slug }) => ({ slug }));

export const load = (async ({ params }) => {
	const project = (await loadProjects()).find(({ slug }) => slug === params.slug);

	if (!project) error(404, 'Not found');

	const loadChart = chartData.get(`/src/lib/charts/${project.slug}/data.server.ts`);

	return { project, chartData: loadChart && (await (await loadChart())()) };
}) satisfies PageServerLoad;
