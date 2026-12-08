import { daysBetween, type IsoDay } from '#lib/chart/scale.ts';
import { day } from '#lib/format.ts';

/** One Node.js release line, from nodevu's support data. `id` is the line's key there (`v22`, `v0.12`). */
export type ReleaseLine = {
	id: string;
	codename?: string;
	newestLts?: string;
	dates: { alpha?: IsoDay; start: IsoDay; lts?: IsoDay; maintenance?: IsoDay; end: IsoDay };
};

/** What the nodevu page's chart draws: every line with a schedule, and the day the site was built. */
export type ReleaseChart = { lines: ReleaseLine[]; today: IsoDay };

export type Phase = 'upcoming' | 'alpha' | 'current' | 'lts' | 'maintenance' | 'end';

export type PhaseSpan = { phase: Exclude<Phase, 'upcoming' | 'end'>; from: IsoDay; to: IsoDay };

/** The phases a line passes through, in order, each running until the next starts or the line ends. */
export const phaseSpans = ({ dates }: ReleaseLine): PhaseSpan[] => {
	const starts = (
		[
			['alpha', dates.alpha],
			['current', dates.start],
			['lts', dates.lts],
			['maintenance', dates.maintenance]
		] as const
	).flatMap(([phase, from]) => (from ? [{ phase, from }] : []));

	return starts.map(({ phase, from }, index) => ({ phase, from, to: starts[index + 1]?.from ?? dates.end }));
};

export const firstDay = (line: ReleaseLine) => line.dates.alpha ?? line.dates.start;

/** The phase a line is in on a day, or nothing before it's out and after it ends. */
const spanAt = (line: ReleaseLine, on: IsoDay) => phaseSpans(line).find((span) => span.from <= on && on < span.to);

/**
 * A line's phase on a day, worked out from its dates rather than read from nodevu's `current` field, which is fixed
 * when the package is built and goes stale with it.
 */
export const phaseAt = (line: ReleaseLine, on: IsoDay): Phase =>
	on >= line.dates.end ? 'end' : (spanAt(line, on)?.phase ?? 'upcoming');

/** A phase as Node.js names it. Odd lines are never LTS, so their maintenance is plain maintenance. */
export const phaseName = (line: ReleaseLine, phase: Phase) =>
	({
		upcoming: 'not out yet',
		alpha: 'alpha',
		current: 'current',
		lts: 'active LTS',
		maintenance: line.dates.lts ? 'maintenance LTS' : 'maintenance',
		end: 'end of life'
	})[phase];

export const lineName = (line: ReleaseLine) => (line.codename ? `${line.id} ${line.codename}` : line.id);

const days = (count: number) => `${count.toLocaleString('en')} ${count === 1 ? 'day' : 'days'}`;

/** Where a line stands on a day, in a few words: "maintenance LTS until apr 30, 2027 (144 days)". */
export const status = (line: ReleaseLine, on: IsoDay) => {
	const span = spanAt(line, on);

	if (span) return `${phaseName(line, span.phase)} until ${day(span.to)} (${days(daysBetween(on, span.to))})`;
	if (on >= line.dates.end) return `end of life since ${day(line.dates.end)}`;

	return `out ${day(firstDay(line))} (${days(daysBetween(on, firstDay(line)))})`;
};

/** The line to show first: the one in active LTS, or failing that the newest still supported. */
export const featured = (lines: ReleaseLine[], on: IsoDay) => {
	const order: Phase[] = ['lts', 'maintenance', 'current', 'alpha'];

	for (const phase of order) {
		const line = lines.find((candidate) => phaseAt(candidate, on) === phase);

		if (line) return line.id;
	}

	return lines[0]?.id;
};

const LIST = new Intl.ListFormat('en', { type: 'conjunction' });

// How each live phase reads after the names of the lines in it, for one line and for several.
const PHRASES: Record<Exclude<Phase, 'end' | 'upcoming'>, [one: string, many: string]> = {
	lts: ['is in active LTS', 'are in active LTS'],
	maintenance: ['is in maintenance', 'are in maintenance'],
	current: ['is current', 'are current'],
	alpha: ['is in alpha', 'are in alpha']
};

/**
 * The chart in a sentence, for everyone and for screen readers first: "on dec 7, 2026, v26 Lithium is in active LTS,
 * v24 Krypton and v22 Jod are in maintenance, and v27 is in alpha. 23 lines have reached end of life." Live lines are
 * named; lines that ended or aren't out yet are counted.
 */
export const summary = (lines: ReleaseLine[], on: IsoDay) => {
	const live = Object.entries(PHRASES).flatMap(([phase, [one, many]]) => {
		const names = lines.filter((line) => phaseAt(line, on) === phase).map(lineName);

		return names.length ? [`${LIST.format(names)} ${names.length === 1 ? one : many}`] : [];
	});
	const count = (phase: Phase, one: string, many: string) => {
		const total = lines.filter((line) => phaseAt(line, on) === phase).length;

		return total === 0 ? '' : ` ${total === 1 ? `1 line ${one}` : `${total} lines ${many}`}.`;
	};
	const rest =
		count('end', 'has reached end of life', 'have reached end of life') +
		count('upcoming', "isn't out yet", "aren't out yet");

	return `on ${day(on)}, ${live.length ? LIST.format(live) : 'no line is supported'}.${rest}`;
};
