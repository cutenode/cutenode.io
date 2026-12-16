import { describe, expect, it } from 'vitest';
import { loadProjectStats } from './client.ts';
import { envelope, HEALTH, RELEASES } from './fixtures.ts';

const API = 'http://localhost:8787';

const PROJECT = {
	schema: 'cutenode-stats/project@1',
	slug: 'atmo.sh',
	name: 'atmo.sh',
	metrics: [
		{
			id: 'health',
			layer: 'generic',
			version: 1,
			view: 'stat',
			title: 'health',
			href: '/v1/projects/atmo.sh/health',
			schema: '/v1/schemas/health@1.json'
		},
		{
			id: 'releases',
			layer: 'generic',
			version: 1,
			view: 'list',
			title: 'releases',
			href: '/v1/projects/atmo.sh/releases',
			schema: '/v1/schemas/releases@1.json'
		}
	]
};

/** A stats API that serves `routes` and 404s everything else, recording what it was asked for. */
const api = (routes: Record<string, unknown>) => {
	const asked: string[] = [];
	const fetcher: typeof fetch = async (input) => {
		const url = new URL(input instanceof Request ? input.url : input);

		asked.push(url.href);

		return url.pathname in routes ? Response.json(routes[url.pathname]) : new Response('not found', { status: 404 });
	};

	return { asked, fetcher };
};

describe('loadProjectStats', () => {
	it("reads a project's metrics and each one's envelope from the API it's given", async () => {
		const health = envelope('health', HEALTH, { project: 'atmo.sh' });
		const releases = envelope('releases', RELEASES, { project: 'atmo.sh', status: 'stale' });
		const { asked, fetcher } = api({
			'/v1/projects/atmo.sh': PROJECT,
			'/v1/projects/atmo.sh/health': health,
			'/v1/projects/atmo.sh/releases': releases
		});

		const stats = await loadProjectStats('atmo.sh', { api: API, fetcher });

		expect(stats).toEqual({
			status: 'ok',
			metrics: [
				{ summary: PROJECT.metrics[0], state: health },
				{ summary: PROJECT.metrics[1], state: releases }
			]
		});
		expect(asked[0]).toBe('http://localhost:8787/v1/projects/atmo.sh');
	});

	it('is unavailable, without throwing, when the API cannot be reached', async () => {
		const fetcher: typeof fetch = () => Promise.reject(new TypeError('fetch failed: getaddrinfo ENOTFOUND'));

		expect(await loadProjectStats('nodevu', { api: API, fetcher })).toEqual({ status: 'unavailable' });
	});

	it('is unavailable when the API answers with an error or a shape it does not know', async () => {
		expect(await loadProjectStats('nodevu', { api: API, ...api({}) })).toEqual({ status: 'unavailable' });
		expect(
			await loadProjectStats('nodevu', { api: API, ...api({ '/v1/projects/nodevu': { schema: 'other' } }) })
		).toEqual({ status: 'unavailable' });
	});

	it('gives up on a request that takes too long', async () => {
		const fetcher: typeof fetch = (_, init) =>
			new Promise((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(init.signal?.reason)));

		expect(await loadProjectStats('nodevu', { api: API, fetcher, timeoutMs: 5 })).toEqual({ status: 'unavailable' });
	});

	it('marks only the metric it could not read as unavailable', async () => {
		const health = envelope('health', HEALTH, { project: 'atmo.sh' });
		const { fetcher } = api({ '/v1/projects/atmo.sh': PROJECT, '/v1/projects/atmo.sh/health': health });

		const stats = await loadProjectStats('atmo.sh', { api: API, fetcher });

		expect(stats.status === 'ok' && stats.metrics.map(({ state }) => state.status)).toEqual(['ok', 'unavailable']);
	});

	it('refuses an envelope whose source is not a web link', async () => {
		const health = envelope('health', HEALTH, {
			project: 'atmo.sh',
			sources: [{ label: 'GitHub', url: 'javascript:alert(document.domain)' }]
		});
		const { fetcher } = api({ '/v1/projects/atmo.sh': PROJECT, '/v1/projects/atmo.sh/health': health });

		const stats = await loadProjectStats('atmo.sh', { api: API, fetcher });

		expect(stats.status === 'ok' && stats.metrics[0].state).toEqual({ status: 'unavailable' });
	});

	it('escapes the slug in the path', async () => {
		const { asked, fetcher } = api({});

		await loadProjectStats('a/b', { api: API, fetcher });

		expect(asked).toEqual(['http://localhost:8787/v1/projects/a%2Fb']);
	});
});
