import { log } from 'evlog';
import { z } from './zod.ts';
import { isHttpUrl } from './shape.ts';

/** The stats API. `VITE_STATS_API` points a build or dev server elsewhere, like a local `wrangler dev`. */
export const STATS_API: string = import.meta.env.VITE_STATS_API || 'https://stats.cutenode.io';

const summarySchema = z.object({
	id: z.string(),
	layer: z.enum(['generic', 'enriched']),
	version: z.number(),
	view: z.enum(['stat', 'timeseries', 'table', 'list']),
	title: z.string(),
	href: z.string(),
	schema: z.string()
});

const projectSchema = z.object({ schema: z.literal('cutenode-stats/project@1'), metrics: z.array(summarySchema) });

/** The envelope every metric answers in. `data` is checked by the view that draws it. */
const envelopeSchema = z.object({
	schema: z.literal('cutenode-stats/metric@1'),
	project: z.string(),
	metric: z.string(),
	version: z.number(),
	status: z.enum(['ok', 'stale', 'unsupported', 'error']),
	fetched_at: z.string().nullable(),
	fresh_until: z.string().nullable(),
	stale_until: z.string().nullable(),
	// Sources become links, so anything but a web link is refused here, where the data comes in.
	sources: z.array(z.object({ label: z.string(), url: z.string().refine(isHttpUrl) })),
	notes: z.array(z.string()),
	unsupported: z.object({ capability: z.string(), level: z.literal([false, 'not_applicable']) }).nullable(),
	error: z.object({ message: z.string() }).nullable(),
	data: z.unknown()
});

export type MetricSummary = z.infer<typeof summarySchema>;
export type MetricEnvelope = z.infer<typeof envelopeSchema>;

/** What a view can be handed: an envelope, one still on its way, or none because the API couldn't be read. */
export type MetricState = MetricEnvelope | { status: 'loading' } | { status: 'unavailable' };

export type ProjectStats =
	| { status: 'ok'; metrics: { summary: MetricSummary; state: MetricState }[] }
	| { status: 'unavailable' };

type Options = { api?: string; fetcher?: typeof fetch; timeoutMs?: number };

/**
 * A project's metrics and each one's envelope, read at build time so pages prerender with them. Nothing here throws:
 * when the API can't be read, the project (or the one metric) comes back `unavailable` and the build logs why.
 */
export const loadProjectStats = async (
	slug: string,
	{ api = STATS_API, fetcher = fetch, timeoutMs = 10_000 }: Options = {}
): Promise<ProjectStats> => {
	const read = async <T>(path: string, schema: z.ZodType<T>) => {
		const response = await fetcher(new URL(path, api), { signal: AbortSignal.timeout(timeoutMs) });

		if (!response.ok) throw new Error(`${path} answered ${response.status}`);

		return schema.parse(await response.json());
	};

	let project: z.infer<typeof projectSchema>;

	try {
		project = await read(`/v1/projects/${encodeURIComponent(slug)}`, projectSchema);
	} catch (error) {
		log.warn({ action: 'stats.project', slug, api, outcome: 'unavailable', reason: String(error) });

		return { status: 'unavailable' };
	}

	const failed: { metric: string; reason: string }[] = [];
	const metrics = await Promise.all(
		project.metrics.map(async (summary) => {
			try {
				return { summary, state: await read(summary.href, envelopeSchema) };
			} catch (error) {
				failed.push({ metric: summary.id, reason: String(error) });

				return { summary, state: { status: 'unavailable' } as const };
			}
		})
	);

	log.info({
		action: 'stats.project',
		slug,
		api,
		outcome: failed.length > 0 ? 'partial' : 'ok',
		statuses: Object.fromEntries(metrics.map(({ summary, state }) => [summary.id, state.status])),
		failed
	});

	return { status: 'ok', metrics };
};
