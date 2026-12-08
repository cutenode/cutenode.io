import { z } from 'zod';
import type { ReleaseLine } from './release-lines.ts';

const day = z.iso.date();

// Only the fields the chart reads. Unknown fields pass through untouched, so a new field in nodevu's data doesn't fail
// the build. `phases.current` is left out on purpose: it's fixed when the package is built (see phaseAt).
const lineSchema = z.object({
	codename: z.string().optional(),
	lts: z.object({ newest: z.string().optional() }).optional(),
	phases: z.object({
		dates: z.object({
			alpha: day.optional(),
			start: day.optional(),
			lts: day.optional(),
			maintenance: day.optional(),
			end: day.optional()
		})
	})
});

const supportSchema = z.record(z.string().regex(/^v\d+(\.\d+)?$/), lineSchema);

// v22 before v20, and v0.12 before v0.10: majors, then minors, newest first.
const version = (id: string) => id.slice(1).split('.').map(Number);

const newestFirst = (a: ReleaseLine, b: ReleaseLine) => {
	const [aMajor, aMinor = 0] = version(a.id);
	const [bMajor, bMinor = 0] = version(b.id);

	return bMajor - aMajor || bMinor - aMinor;
};

/**
 * Release lines from @nodevu/static's `data/support.json`, newest first. Lines with no start or end date (the oldest
 * v0 lines) can't be placed on a timeline, so they're left out. Throws when the data isn't support data at all.
 */
export const parseSupport = (support: unknown): ReleaseLine[] =>
	Object.entries(supportSchema.parse(support))
		.flatMap(([id, { codename, lts, phases }]): ReleaseLine[] => {
			const { alpha, start, lts: ltsDay, maintenance, end } = phases.dates;

			if (!start || !end) return [];

			return [
				{
					id,
					...(codename && { codename }),
					// 1.x of the package writes "22.11.0", 2.x writes "v26.14.0".
					...(lts?.newest && { newestLts: `v${lts.newest.replace(/^v/, '')}` }),
					dates: { alpha, start, lts: ltsDay, maintenance, end }
				}
			];
		})
		.toSorted(newestFirst);
