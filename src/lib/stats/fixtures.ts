import type { MetricEnvelope, MetricState, MetricSummary, ProjectStats } from './client.ts';
import type { MetricData } from './types.gen.ts';

/**
 * Sample envelopes for stories and tests, shaped like the stats API's. Each metric's data is typed from its JSON
 * Schema, so a fixture that drifts from the API stops compiling.
 */
export const envelope = <Id extends keyof MetricData>(
	metric: Id,
	data: MetricData[Id] | null,
	fields: Partial<MetricEnvelope> = {}
): MetricEnvelope => ({
	schema: 'cutenode-stats/metric@1',
	project: 'nodevu',
	metric,
	version: 1,
	status: 'ok',
	fetched_at: '2026-12-15T21:10:00.000Z',
	fresh_until: '2026-12-15T22:10:00.000Z',
	stale_until: '2026-12-22T21:10:00.000Z',
	sources: [{ label: 'GitHub', url: 'https://github.com/cutenode/nodevu' }],
	notes: [],
	unsupported: null,
	error: null,
	data,
	...fields
});

const days = (count: number) =>
	Array.from({ length: count }, (_, index) =>
		new Date(Date.UTC(2026, 11, 15 - count + index)).toISOString().slice(0, 10)
	);

export const HEALTH: MetricData['health'] = {
	stars: 112,
	forks: 9,
	open_issues: 4,
	open_prs: 2,
	pushed_at: '2026-12-14T18:02:11Z'
};

export const DOCS_COVERAGE: MetricData['docs-coverage'] = {
	available: true,
	percent: 96.4,
	documented: 214,
	total: 222
};

export const NO_DOCS_COVERAGE: MetricData['docs-coverage'] = {
	available: false,
	percent: null,
	documented: null,
	total: null
};

// A month of downloads with a weekly dip, like a real package's.
export const DOWNLOADS: MetricData['downloads'] = {
	registry: 'npm',
	package: '@nodevu/core',
	daily: days(30).map((day, index) => ({ day, total: index % 7 < 2 ? 12 + index : 40 + ((index * 13) % 25) })),
	total: 41_233
};

export const BACKLOG: MetricData['backlog'] = {
	timezone: 'America/New_York',
	method: 'rebuilt',
	samples: days(14).map((day, index) => ({
		day,
		issues: { open: 6 - (index % 3), lt_7d: index % 2, d7_30: 2, d30_90: 1, gt_90d: 2 },
		prs: { open: 3 + (index % 4), lt_7d: 2, d7_30: index % 3, d30_90: 0, gt_90d: 1 }
	}))
};

// A month of issues and pull requests coming and going, a few a day at most.
export const ACTIVITY: MetricData['activity'] = {
	timezone: 'America/New_York',
	method: 'rebuilt',
	daily: days(30).map((day, index) => ({
		day,
		issues_opened: index % 4 === 0 ? 2 : index % 3 === 0 ? 1 : 0,
		prs_opened: (index * 7) % 5 === 0 ? 3 : index % 2,
		completed: index % 5 === 0 ? 1 : 0,
		not_planned: index % 11 === 0 ? 1 : 0,
		other_closed: 0,
		merged: index % 3 === 1 ? 2 : 0,
		closed_unmerged: index % 13 === 0 ? 1 : 0
	}))
};

export const RELEASE_LINES: MetricData['release-lines'] = {
	columns: ['Line', 'Status', 'Codename', 'Newest', 'Released', 'End of life'],
	rows: [
		['v25', 'Current', null, 'v25.2.1', '2025-11-17', '2026-06-01'],
		['v24', 'Active LTS', 'Krypton', 'v24.12.0', '2025-12-10', '2028-04-30'],
		['v22', 'Maintenance LTS', 'Jod', 'v22.21.1', '2025-10-28', '2027-04-30']
	]
};

export const RELEASES: MetricData['releases'] = {
	items: [
		{
			version: 'v2.0.0',
			published_at: '2026-12-07T20:40:25Z',
			prerelease: false,
			url: 'https://github.com/cutenode/nodevu/releases/tag/v2.0.0',
			source: 'github'
		},
		{
			version: 'v2.0.0-rc.1',
			published_at: '2026-11-30T15:00:00Z',
			prerelease: true,
			url: 'https://github.com/cutenode/nodevu/releases/tag/v2.0.0-rc.1',
			source: 'github'
		}
	]
};

export const WAITING: MetricData['waiting'] = {
	items: [
		{
			number: 161,
			title: 'docs: explain the release schedule fields',
			url: 'https://github.com/cutenode/nodevu/pull/161',
			author: 'someone',
			age_days: 31,
			comments: 0,
			reviews: 0,
			first_maintainer_response_at: null
		}
	]
};

export const LOADING: MetricState = { status: 'loading' };

export const UNAVAILABLE: MetricState = { status: 'unavailable' };

/** A refresh that failed after an earlier one worked: the last good data, a week old. */
export const stale = <Id extends keyof MetricData>(metric: Id, data: MetricData[Id]) =>
	envelope(metric, data, {
		status: 'stale',
		fetched_at: '2026-12-08T21:10:00.000Z',
		error: { message: 'GitHub answered 502' }
	});

/** A fetch that failed with nothing to fall back on. */
export const failed = (metric: keyof MetricData) =>
	envelope(metric, null, { status: 'error', error: { message: 'GitHub answered 502' } });

/** A forge that can't do what the metric reads, so nothing was fetched. */
export const unsupported = (metric: keyof MetricData, capability: string, level: false | 'not_applicable') =>
	envelope(metric, null, {
		status: 'unsupported',
		fetched_at: null,
		fresh_until: null,
		stale_until: null,
		unsupported: { capability, level }
	});

/** A metric as `/v1/projects/nodevu` lists it. */
export const summary = (
	id: keyof MetricData,
	view: MetricSummary['view'],
	fields: Partial<MetricSummary> = {}
): MetricSummary => ({
	id,
	layer: 'generic',
	version: 1,
	view,
	title: id.replace('-', ' '),
	href: `/v1/projects/nodevu/${id}`,
	schema: `/v1/schemas/${id}@1.json`,
	...fields
});

/** nodevu's stats as a build reads them, with data for every metric. */
export const PROJECT_STATS: ProjectStats = {
	status: 'ok',
	metrics: [
		{ summary: summary('health', 'stat'), state: envelope('health', HEALTH) },
		{ summary: summary('backlog', 'timeseries'), state: envelope('backlog', BACKLOG) },
		{ summary: summary('activity', 'timeseries'), state: envelope('activity', ACTIVITY) },
		{ summary: summary('waiting', 'list', { title: 'waiting on a review' }), state: envelope('waiting', WAITING) },
		{ summary: summary('releases', 'list'), state: envelope('releases', RELEASES) },
		{ summary: summary('downloads', 'timeseries'), state: envelope('downloads', DOWNLOADS) },
		{ summary: summary('docs-coverage', 'stat'), state: envelope('docs-coverage', DOCS_COVERAGE) }
	]
};

/** A stats API that serves `routes` and 404s everything else, recording what it was asked for. */
export const statsApi = (routes: Record<string, unknown>) => {
	const asked: string[] = [];
	const fetcher: typeof fetch = async (input) => {
		const url = new URL(input instanceof Request ? input.url : input);

		asked.push(url.href);

		return url.pathname in routes ? Response.json(routes[url.pathname]) : new Response('not found', { status: 404 });
	};

	return { asked, fetcher };
};
