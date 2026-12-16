import { describe, expect, it } from 'vitest';
import {
	BACKLOG,
	DOCS_COVERAGE,
	DOWNLOADS,
	HEALTH,
	NO_DOCS_COVERAGE,
	RELEASE_LINES,
	RELEASES,
	WAITING
} from './fixtures.ts';
import { formatValue, listModel, statModel, tableModel, timeseriesModel } from './shape.ts';

describe('formatValue', () => {
	it('writes values as the site does', () => {
		expect(formatValue(41_233)).toBe('41,233');
		expect(formatValue(96.44)).toBe('96.4');
		expect(formatValue('2026-12-14T18:02:11Z')).toBe('dec 14, 2026');
		expect(formatValue('2026-12-14T18:02:11+02:00')).toBe('dec 14, 2026');
		expect(formatValue('2028-04-30')).toBe('apr 30, 2028');
		expect(formatValue('v24.12.0')).toBe('v24.12.0');
		expect(formatValue(true)).toBe('yes');
		expect(formatValue(false)).toBe('no');
		expect(formatValue(null)).toBe('');
	});
});

describe('statModel', () => {
	it("lists a flat object's known values under readable labels", () => {
		expect(statModel({ ...HEALTH, open_prs: null })).toEqual([
			{ label: 'stars', value: '112' },
			{ label: 'forks', value: '9' },
			{ label: 'open issues', value: '4' },
			{ label: 'pushed at', value: 'dec 14, 2026' }
		]);
		expect(statModel(DOCS_COVERAGE)?.map(({ label }) => label)).toEqual(['percent', 'documented', 'total']);
	});

	it('is empty when the data says it is not available yet', () => {
		expect(statModel(NO_DOCS_COVERAGE)).toEqual([]);
	});

	it('does not read nested or non-object data', () => {
		expect(statModel(BACKLOG)).toBeNull();
		expect(statModel([1, 2])).toBeNull();
		expect(statModel(3)).toBeNull();
	});
});

describe('timeseriesModel', () => {
	it('draws one series per number in a sample, nested ones included', () => {
		const model = timeseriesModel(BACKLOG);

		expect(model?.days).toHaveLength(14);
		expect(model?.series.map(({ label }) => label)).toEqual([
			'issues open',
			'issues lt 7d',
			'issues d7 30',
			'issues d30 90',
			'issues gt 90d',
			'prs open',
			'prs lt 7d',
			'prs d7 30',
			'prs d30 90',
			'prs gt 90d'
		]);
		expect(model?.series[0].values.slice(0, 3)).toEqual([6, 5, 4]);
	});

	it("finds the samples wherever they are, and says each series' latest value", () => {
		const model = timeseriesModel(DOWNLOADS);

		expect(model?.series).toHaveLength(1);
		expect(model?.series[0].latest).toBe(String(DOWNLOADS.daily.at(-1)?.total));
	});

	it('counts a number missing from a later sample as zero', () => {
		const model = timeseriesModel({ daily: [{ day: '2026-12-01', total: 3 }, { day: '2026-12-02' }] });

		expect(model?.series[0].values).toEqual([3, 0]);
	});

	it('is empty with no samples, and null without a day series', () => {
		expect(timeseriesModel({ daily: [] })).toEqual({ days: [], series: [] });
		expect(timeseriesModel(HEALTH)).toBeNull();
		expect(timeseriesModel({ daily: [{ total: 1 }] })).toBeNull();
		expect(timeseriesModel(null)).toBeNull();
	});
});

describe('tableModel', () => {
	it('writes every cell as text', () => {
		expect(tableModel(RELEASE_LINES)?.rows[0]).toEqual([
			'v25',
			'Current',
			'',
			'v25.2.1',
			'nov 17, 2025',
			'jun 1, 2026'
		]);
	});

	it('is null without string columns and rows of values', () => {
		expect(tableModel({ columns: [1], rows: [] })).toBeNull();
		expect(tableModel({ columns: ['a'], rows: [[{}]] })).toBeNull();
		expect(tableModel({ columns: ['a'] })).toBeNull();
		expect(tableModel('table')).toBeNull();
	});
});

describe('listModel', () => {
	it('leads each item with its title or version and links its url', () => {
		expect(listModel(WAITING)).toEqual([
			{
				text: 'docs: explain the release schedule fields',
				href: 'https://github.com/cutenode/nodevu/pull/161',
				details: ['number 161', 'author someone', 'age days 31', 'comments 0', 'reviews 0']
			}
		]);
		expect(listModel(RELEASES)?.[1]).toEqual({
			text: 'v2.0.0-rc.1',
			href: 'https://github.com/cutenode/nodevu/releases/tag/v2.0.0-rc.1',
			details: ['published at nov 30, 2026', 'prerelease', 'source github']
		});
	});

	it('links web urls in any case', () => {
		expect(listModel({ items: [{ title: 'a', url: 'HTTPS://example.com' }] })?.[0].href).toBe('HTTPS://example.com');
	});

	it('links only web urls, and joins the values of an item with nothing to lead with', () => {
		expect(listModel({ items: [{ url: 'javascript:alert(1)', count: 2, kind: 'x' }] })).toEqual([
			{ text: 'count 2, kind x', href: undefined, details: [] }
		]);
	});

	it('is null without a list of objects', () => {
		expect(listModel({ items: [1] })).toBeNull();
		expect(listModel({ entries: [] })).toBeNull();
	});
});
