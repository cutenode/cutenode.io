import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import ProjectRow from '#lib/components/ProjectRow.svelte';
import { ACTIVE, ARCHIVED, LONG_NAME, NO_STARS, TANGLED } from '#lib/fixtures.ts';
import { PROJECT_STATS, statsApi } from './fixtures.ts';

const metrics = PROJECT_STATS.status === 'ok' ? PROJECT_STATS.metrics : [];

/**
 * The stats API, as the browser's fetch, answering for these projects' metrics. What's read is kept for the visit, so
 * each test uses its own projects.
 */
const stubApi = (...slugs: string[]) => {
	const routes: Record<string, unknown> = {};

	for (const slug of slugs) {
		const summaries = [];

		for (const { summary, state } of metrics) {
			const href = summary.href.replace('nodevu', slug);

			summaries.push({ ...summary, href });
			routes[href] = state;
		}
		routes[`/v1/projects/${slug}`] = { schema: 'cutenode-stats/project@1', metrics: summaries };
	}

	const { asked, fetcher } = statsApi(routes);

	vi.stubGlobal('fetch', fetcher);

	return asked;
};

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("an index row's stats", () => {
	it("are listed once the row is in view, and read in full when it's hovered", async () => {
		const asked = stubApi(ACTIVE.slug);

		await render(ProjectRow, { project: ACTIVE, prefetchStats: true });
		await expect.poll(() => asked).toEqual([`http://127.0.0.1:9/v1/projects/${ACTIVE.slug}`]);

		await userEvent.hover(page.getByRole('link', { name: ACTIVE.name }));
		await expect.poll(() => asked).toHaveLength(1 + metrics.length);
	});

	it('wait until the row is in view', async () => {
		const asked = stubApi(ARCHIVED.slug);
		// The browser decides when a row is in view, so this test says when instead.
		let report: (isIntersecting: boolean) => void = () => {};

		vi.stubGlobal(
			'IntersectionObserver',
			class {
				constructor(callback: (entries: Pick<IntersectionObserverEntry, 'isIntersecting'>[]) => void) {
					report = (isIntersecting) => callback([{ isIntersecting }]);
				}
				observe() {}
				disconnect() {}
			}
		);
		await render(ProjectRow, { project: ARCHIVED, prefetchStats: true });

		report(false);
		expect(asked).toEqual([]);
		report(true);
		expect(asked).toEqual([`http://127.0.0.1:9/v1/projects/${ARCHIVED.slug}`]);
	});

	it('are read in full when the row takes focus', async () => {
		const asked = stubApi(NO_STARS.slug);

		await render(ProjectRow, { project: NO_STARS, prefetchStats: true });
		await userEvent.tab();
		await expect.poll(() => asked).toHaveLength(1 + metrics.length);
	});

	it('are left alone when the build found no stats API', async () => {
		const asked = stubApi(TANGLED.slug, LONG_NAME.slug);

		await render(ProjectRow, { project: TANGLED });
		await render(ProjectRow, { project: LONG_NAME, prefetchStats: true });
		await userEvent.hover(page.getByRole('link', { name: TANGLED.name }));
		// The row that reads ahead has asked by now, so the other one had the same chance.
		await expect.poll(() => asked).toContain(`http://127.0.0.1:9/v1/projects/${LONG_NAME.slug}`);
		expect(asked.filter((url) => url.includes(TANGLED.slug))).toEqual([]);
	});
});
