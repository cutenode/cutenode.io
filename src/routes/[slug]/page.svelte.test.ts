import { describe, expect, it } from 'vitest';
import { LATEST } from '#lib/charts/nodevu/fixtures.ts';
import { ACTIVE, OWN_SITE } from '#lib/fixtures.ts';
import { PROJECT_STATS } from '#lib/stats/fixtures.ts';
import { load } from './+page.ts';

// In the browser, where the page loads a chart's drawing after the server's data arrives.
const event = (data: object) =>
	// SAFETY: the load only reads `data`.
	({ data }) as Parameters<typeof load>[0];

describe('the project page', () => {
	it("loads nodevu's chart drawing, and passes on the data and stats from the build", async () => {
		const { chart, stats } = await load(event({ project: OWN_SITE, chartData: LATEST, stats: PROJECT_STATS }));

		expect(chart?.data).toBe(LATEST);
		expect(chart?.Component).toBeTypeOf('function');
		expect(stats).toBe(PROJECT_STATS);
	});

	it('loads no chart for a project without one', async () => {
		expect(
			(await load(event({ project: ACTIVE, chartData: undefined, stats: { status: 'unavailable' } }))).chart
		).toBeUndefined();
	});
});
