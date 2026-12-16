import support from '@nodevu/static/data/support.json';
import { log } from 'evlog';
import { parseSupport } from './parse.ts';
import type { ReleaseChart } from './release-lines.ts';

/** The stats API metric this chart draws, so the page shows the chart in its place. */
export const metric = 'release-lines';

/**
 * The release lines as @nodevu/static has them, read from the installed package at build time, so the chart moves
 * when the package is bumped and the site deploys. If the data stops parsing, the build logs why and the chart shows
 * its empty state instead of failing the build.
 */
export const load = (now = new Date(), source: unknown = support): ReleaseChart => {
	const today = now.toISOString().slice(0, 10);

	try {
		const lines = parseSupport(source);

		log.info({ action: 'chart.nodevu', outcome: 'ok', lines: lines.length, newest: lines[0]?.id });

		return { lines, today };
	} catch (error) {
		log.warn({ action: 'chart.nodevu', outcome: 'failed', reason: String(error) });

		return { lines: [], today };
	}
};
