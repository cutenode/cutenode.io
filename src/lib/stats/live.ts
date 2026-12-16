import { log } from 'evlog';
import { readEnvelope, readProject, type MetricEnvelope, type MetricState } from './client.ts';

/**
 * Stats in the browser, on top of what the build prerendered. A panel re-reads its envelope only once the API's
 * `fresh_until` has passed, and the index reads a project's ahead of a visit. Both share what's been read this visit,
 * so a page opened from the index starts from the prefetched envelopes. Nothing here throws: a failed read keeps the
 * envelope the panel already has.
 */

type Options = { fetcher?: typeof fetch; now?: number };

// The newest envelope read this visit for each href, and the reads still on their way.
const envelopes = new Map<string, MetricEnvelope>();
const reading = new Map<string, Promise<void>>();
const projects = new Map<string, Promise<string[]>>();

const isStale = ({ fresh_until }: MetricEnvelope, now: number) =>
	fresh_until !== null && Date.parse(fresh_until) <= now;

/** Whichever was fetched later. An envelope with no fetch time (unsupported) is older than any that has one. */
const newer = (a: MetricEnvelope | undefined, b: MetricEnvelope | undefined) =>
	!a || (b && (b.fetched_at ?? '') > (a.fetched_at ?? '')) ? b : a;

const fetchEnvelope = (href: string, fetcher?: typeof fetch) => {
	const read = async () => {
		try {
			const envelope = await readEnvelope(href, { fetcher });

			// An error envelope has nothing to show, so the panel keeps what it has, as with any failed read.
			if (envelope.status === 'error') throw new Error(envelope.error?.message ?? 'error envelope');

			envelopes.set(href, newer(envelopes.get(href), envelope) ?? envelope);
		} catch (error) {
			log.warn({ action: 'stats.refresh', href, outcome: 'kept', reason: String(error) });
		} finally {
			reading.delete(href);
		}
	};
	const pending = reading.get(href) ?? read();

	reading.set(href, pending);

	return pending;
};

/**
 * The newest envelope there is for a panel: the one it has, one read earlier this visit, or, once both are past
 * `fresh_until`, one read now. Undefined when the panel has no envelope and none could be read.
 */
export const freshest = async (
	href: string,
	state: MetricState,
	{ fetcher, now = Date.now() }: Options = {}
): Promise<MetricEnvelope | undefined> => {
	const known = newer('schema' in state ? state : undefined, envelopes.get(href));

	if (known && !isStale(known, now)) return known;

	await fetchEnvelope(href, fetcher);

	return newer(known, envelopes.get(href));
};

/**
 * Reads ahead for a project the visitor may open. In view, it asks for the project's metric list, which also has the
 * API warm its caches; on hover or focus (`full`) it reads each metric's envelope too. Each read happens once a visit.
 */
export const prefetch = async (
	slug: string,
	{ full = false, fetcher }: { full?: boolean; fetcher?: typeof fetch } = {}
) => {
	const hrefs =
		projects.get(slug) ??
		readProject(slug, { fetcher }).then(
			({ metrics }) => metrics.map(({ href }) => href),
			(error: unknown) => {
				log.warn({ action: 'stats.prefetch', slug, outcome: 'skipped', reason: String(error) });
				projects.delete(slug);

				return [];
			}
		);

	projects.set(slug, hrefs);

	if (full) {
		await Promise.all((await hrefs).filter((href) => !envelopes.has(href)).map((href) => fetchEnvelope(href, fetcher)));
	}
};
