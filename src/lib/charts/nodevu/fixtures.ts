import latest from './fixtures/support-2026-12-07.json';
import { parseSupport } from './parse.ts';
import type { ReleaseChart } from './release-lines.ts';

export const TODAY = '2026-12-07';

/** nodevu's support data on main as of Dec 7, 2026 (cutenode/nodevu@9557c70): every line through v27's alpha. */
export const LATEST: ReleaseChart = { lines: parseSupport(latest), today: TODAY };

/** The same lines, seen from a build long after every one of them ended. */
export const ALL_ENDED: ReleaseChart = { ...LATEST, today: '2031-06-01' };

/** Two lines only, to read the chart at its smallest. */
export const TWO_LINES: ReleaseChart = {
	lines: LATEST.lines.filter(({ id }) => id === 'v24' || id === 'v25'),
	today: TODAY
};

/** No data at all: what the page shows when the package's data stops parsing. */
export const EMPTY: ReleaseChart = { lines: [], today: TODAY };
