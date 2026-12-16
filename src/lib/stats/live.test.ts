import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MetricEnvelope } from './client.ts';
import type * as Live from './live.ts';
import { envelope, failed, PROJECT_STATS, RELEASES, statsApi, summary, unsupported } from './fixtures.ts';

const HREF = '/v1/projects/nodevu/releases';

// The build's envelope is fresh until 22:10 on dec 15.
const BEFORE = Date.parse('2026-12-15T22:00:00Z');
const AFTER = Date.parse('2026-12-15T23:00:00Z');

const BUILT = envelope('releases', RELEASES);
const NEWER: MetricEnvelope = {
	...envelope('releases', { items: [{ ...RELEASES.items[0], version: 'v2.1.0' }] }),
	fetched_at: '2026-12-15T22:30:00.000Z',
	fresh_until: '2026-12-15T23:30:00.000Z'
};

// What's been read is kept for the whole visit, so each test starts a new one.
let live: typeof Live;

beforeEach(async () => {
	vi.resetModules();
	live = await import('./live.ts');
});

describe('freshest', () => {
	it("keeps the build's envelope, reading nothing, until its fresh_until passes", async () => {
		const { asked, fetcher } = statsApi({ [HREF]: NEWER });

		expect(await live.freshest(HREF, BUILT, { fetcher, now: BEFORE })).toBe(BUILT);
		expect(asked).toEqual([]);
	});

	it('reads the envelope again once fresh_until has passed', async () => {
		const { asked, fetcher } = statsApi({ [HREF]: NEWER });

		expect(await live.freshest(HREF, BUILT, { fetcher, now: AFTER })).toEqual(NEWER);
		expect(asked).toEqual([`http://127.0.0.1:9${HREF}`]);
	});

	it.each([
		['fails', {}],
		['answers an error', { [HREF]: { ...failed('releases'), fetched_at: NEWER.fetched_at } }],
		[
			'answers an error with no message',
			{ [HREF]: { ...failed('releases'), fetched_at: NEWER.fetched_at, error: null } }
		],
		['answers a shape it does not know', { [HREF]: { schema: 'other' } }],
		['is older', { [HREF]: { ...NEWER, fetched_at: '2026-12-14T00:00:00.000Z' } }],
		['has no fetch time', { [HREF]: { ...NEWER, fetched_at: null } }]
	])("keeps the build's envelope when the read %s", async (_, routes) => {
		expect(await live.freshest(HREF, BUILT, { fetcher: statsApi(routes).fetcher, now: AFTER })).toBe(BUILT);
	});

	it('takes any read over an envelope with no fetch time', async () => {
		const undated = { ...BUILT, fetched_at: null };

		expect(await live.freshest(HREF, undated, { fetcher: statsApi({ [HREF]: NEWER }).fetcher, now: AFTER })).toEqual(
			NEWER
		);
	});

	it('never reads again for a metric the forge has no way to answer', async () => {
		const { asked, fetcher } = statsApi({ [HREF]: NEWER });
		const state = unsupported('releases', 'releases.list', 'not_applicable');

		expect(await live.freshest(HREF, state, { fetcher, now: AFTER })).toBe(state);
		expect(asked).toEqual([]);
	});

	it('shares one read between panels asking at once, and reuses it after', async () => {
		const { asked, fetcher } = statsApi({ [HREF]: NEWER });

		await Promise.all([
			live.freshest(HREF, BUILT, { fetcher, now: AFTER }),
			live.freshest(HREF, BUILT, { fetcher, now: AFTER })
		]);
		expect(await live.freshest(HREF, BUILT, { fetcher, now: AFTER })).toEqual(NEWER);
		expect(asked).toHaveLength(1);
	});

	it('gives nothing for a panel with no envelope when none can be read', async () => {
		expect(await live.freshest(HREF, { status: 'loading' }, { fetcher: statsApi({}).fetcher })).toBeUndefined();
	});
});

describe('prefetch', () => {
	const built = PROJECT_STATS.status === 'ok' ? PROJECT_STATS.metrics : [];
	const metrics = built.map((metric) => metric.summary);
	const PROJECT = { schema: 'cutenode-stats/project@1', metrics };
	// The API, answering for every metric the project lists.
	const ENVELOPES = Object.fromEntries(built.map(({ summary: { href }, state }) => [href, state]));

	it("asks only for the project's metric list in view, and each envelope on approach, once each", async () => {
		const { asked, fetcher } = statsApi({ ...ENVELOPES, '/v1/projects/nodevu': PROJECT, [HREF]: NEWER });

		await live.prefetch('nodevu', { fetcher });
		expect(asked).toEqual(['http://127.0.0.1:9/v1/projects/nodevu']);

		await live.prefetch('nodevu', { full: true, fetcher });
		await live.prefetch('nodevu', { full: true, fetcher });
		expect(asked).toHaveLength(1 + metrics.length);
	});

	it('hands a page opened afterwards the envelopes it read, with no second read', async () => {
		const { asked, fetcher } = statsApi({ ...ENVELOPES, '/v1/projects/nodevu': PROJECT, [HREF]: NEWER });

		await live.prefetch('nodevu', { full: true, fetcher });
		const reads = asked.length;

		expect(await live.freshest(HREF, BUILT, { fetcher, now: AFTER })).toEqual(NEWER);
		expect(asked).toHaveLength(reads);
	});

	it('gives up quietly when the list cannot be read, and tries again next time', async () => {
		const { asked, fetcher } = statsApi({});

		await live.prefetch('nodevu', { full: true, fetcher });
		await live.prefetch('nodevu', { fetcher });
		expect(asked).toEqual(['http://127.0.0.1:9/v1/projects/nodevu', 'http://127.0.0.1:9/v1/projects/nodevu']);
	});

	it('reads only envelopes it has not read already', async () => {
		const { asked, fetcher } = statsApi({
			'/v1/projects/nodevu': { ...PROJECT, metrics: [summary('releases', 'list')] },
			[HREF]: NEWER
		});

		await live.freshest(HREF, BUILT, { fetcher, now: AFTER });
		await live.prefetch('nodevu', { full: true, fetcher });
		expect(asked.filter((url) => url.endsWith(HREF))).toHaveLength(1);
	});
});
