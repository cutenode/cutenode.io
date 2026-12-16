import { groupProjects } from '#lib/project.ts';
import { loadProjects } from '#lib/server/projects.ts';
import { statsApiAnswers } from '#lib/stats/client.ts';
import type { PageServerLoad } from './$types';

export const load = (async () => ({
	groups: groupProjects(await loadProjects()),
	prefetchStats: await statsApiAnswers()
})) satisfies PageServerLoad;
