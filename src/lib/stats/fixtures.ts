import type { MetricEnvelope, MetricState } from './client.ts';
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
