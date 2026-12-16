import { day } from '#lib/format.ts';

/**
 * What each generic view needs from a metric's data, worked out from the data alone, so a new metric renders with no
 * change here. Each returns null when the data doesn't have its view's shape.
 */

type Scalar = string | number | boolean | null;

/** A web link, so data from the API can't make a `javascript:` or `data:` link. */
export const isHttpUrl = (value: unknown): value is string => typeof value === 'string' && /^https?:\/\//i.test(value);

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

const isScalar = (value: unknown): value is Scalar =>
	value === null || ['string', 'number', 'boolean'].includes(typeof value);

/** `open_issues` to "open issues", `issues.lt_7d` to "issues lt 7d". */
export const label = (key: string) => key.replaceAll(/[_.]/g, ' ');

const isoDate = /^\d{4}-\d{2}-\d{2}(?:T[\d:.]+(?:Z|[+-]\d{2}:\d{2}))?$/;

/** A value as the site writes it: dates as days, numbers with separators and at most one decimal, null as nothing. */
export const formatValue = (value: Scalar): string => {
	if (value === null) return '';
	if (typeof value === 'boolean') return value ? 'yes' : 'no';
	if (typeof value === 'number') return value.toLocaleString('en', { maximumFractionDigits: 1 });

	return isoDate.test(value) ? day(value) : value;
};

export type StatModel = { label: string; value: string }[];

/**
 * A flat object's known values. `available` only says whether the rest is known, so it isn't one of them, and data
 * with nothing known (a coverage file not published yet) is empty.
 */
export const statModel = (data: unknown): StatModel | null => {
	if (!isRecord(data)) return null;

	const entries = Object.entries(data);

	if (!entries.every((entry): entry is [string, Scalar] => isScalar(entry[1]))) return null;

	return entries.flatMap(([key, value]) =>
		key === 'available' || value === null ? [] : [{ label: label(key), value: formatValue(value) }]
	);
};

export type Series = { label: string; values: number[]; latest: string };
export type TimeseriesModel = { days: string[]; series: Series[] };

/** Every number in a sample, nested ones included, by its dotted path. */
const numbers = (sample: Record<string, unknown>, prefix = ''): [string, number][] =>
	Object.entries(sample).flatMap(([key, value]) => {
		const path = prefix + key;

		if (typeof value === 'number') return [[path, value]];

		return isRecord(value) ? numbers(value, `${path}.`) : [];
	});

/** The first array of `{ day, ... }` samples in the data, with one series per number in a sample. */
export const timeseriesModel = (data: unknown): TimeseriesModel | null => {
	if (!isRecord(data)) return null;

	const samples = Object.values(data).find(
		(value): value is Record<string, unknown>[] =>
			Array.isArray(value) && value.every((sample) => isRecord(sample) && typeof sample.day === 'string')
	);

	if (!samples) return null;

	const paths = samples.length > 0 ? numbers(samples[0]).map(([path]) => path) : [];
	const rows = samples.map((sample) => new Map(numbers(sample)));

	return {
		days: samples.map((sample) => String(sample.day)),
		series: paths.map((path) => {
			const values = rows.map((row) => row.get(path) ?? 0);

			return { label: label(path), values, latest: formatValue(values[values.length - 1]) };
		})
	};
};

export type TableModel = { columns: string[]; rows: string[][] };

/** `{ columns, rows }`, with every cell written as text. */
export const tableModel = (data: unknown): TableModel | null => {
	if (!isRecord(data) || !Array.isArray(data.columns) || !Array.isArray(data.rows)) return null;

	const columns: unknown[] = data.columns;
	const rows: unknown[] = data.rows;
	const isText = (column: unknown): column is string => typeof column === 'string';
	const isRow = (row: unknown): row is Scalar[] => Array.isArray(row) && row.every(isScalar);

	if (!columns.every(isText) || !rows.every(isRow)) return null;

	return { columns, rows: rows.map((row) => row.map(formatValue)) };
};

export type ListItem = { text: string; href?: string; details: string[] };

/** The field an item leads with, when it has one of these. */
const leads = ['title', 'name', 'version'];

/** `{ items }`: each item leads with its title, name or version, links to its url, and lists its other known values. */
export const listModel = (data: unknown): ListItem[] | null => {
	if (!isRecord(data) || !Array.isArray(data.items) || !data.items.every(isRecord)) return null;

	return data.items.map((item: Record<string, unknown>) => {
		const lead = leads.find((key) => typeof item[key] === 'string') ?? '';
		const href = isHttpUrl(item.url) ? item.url : undefined;
		const details = Object.entries(item).flatMap(([key, value]) => {
			if (key === lead || key === 'url' || !isScalar(value) || value === null || value === false) return [];

			return [value === true ? label(key) : `${label(key)} ${formatValue(value)}`];
		});

		return { text: lead ? String(item[lead]) : details.join(', '), href, details: lead ? details : [] };
	});
};
