import support from '@nodevu/static/data/support.json';
import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';
import { load } from './data.server.ts';
import latest from './fixtures/support-2026-12-07.json';
import { parseSupport } from './parse.ts';

const BUILT = new Date('2026-12-07T19:00:00Z');

describe('parseSupport', () => {
	const lines = parseSupport(latest);

	it('keeps every line with a schedule, newest first', () => {
		expect(lines.map(({ id }) => id)).toEqual([
			...Array.from({ length: 24 }, (_, index) => `v${27 - index}`),
			'v0.12',
			'v0.10',
			'v0.8'
		]);
	});

	it('reads codenames, LTS versions and dates', () => {
		expect(lines.find(({ id }) => id === 'v22')).toEqual({
			id: 'v22',
			codename: 'Jod',
			newestLts: 'v22.23.5',
			dates: { start: '2024-04-24', lts: '2024-10-29', maintenance: '2025-10-21', end: '2027-04-30' }
		});
		// An empty codename is no codename.
		expect(lines.find(({ id }) => id === 'v27')).not.toHaveProperty('codename');
	});

	it('reads the 1.x package shape, whose LTS versions have no "v"', () => {
		const old = parseSupport({
			v22: {
				codename: 'Jod',
				lts: { newest: '22.11.0' },
				phases: { dates: { start: '2024-04-24', end: '2027-04-30' } }
			}
		});

		expect(old[0]?.newestLts).toBe('v22.11.0');
	});

	it("throws on data that isn't support data", () => {
		expect(() => parseSupport({ v22: { phases: { dates: { start: 'soon' } } } })).toThrow(ZodError);
		expect(() => parseSupport({ latest: { phases: { dates: {} } } })).toThrow(ZodError);
		expect(() => parseSupport(null)).toThrow(ZodError);
	});
});

describe('load', () => {
	it('reads the installed @nodevu/static and dates the chart by the build', () => {
		const chart = load(BUILT);

		expect(chart.today).toBe('2026-12-07');
		expect(chart.lines).toEqual(parseSupport(support));
		expect(chart.lines.map(({ id }) => id)).toContain('v22');
	});

	it('gives the empty chart when the data stops parsing, so the build carries on', () => {
		expect(load(BUILT, { v22: 'not a line' })).toEqual({ lines: [], today: '2026-12-07' });
	});
});
