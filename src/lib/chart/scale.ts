import { scaleUtc } from 'd3-scale';
import { utcDay, utcMonth, utcYear } from 'd3-time';

/** A calendar day as `YYYY-MM-DD`, the shape every date in chart data takes. Days sort as plain strings. */
export type IsoDay = string;

/** A gridline on the first of a year, with a label on the years `timeScale` names. */
export type Tick = { day: IsoDay; x: number; label?: string };

export type TimeScale = {
	domain: [IsoDay, IsoDay];
	/** Where a day sits across the plot, as a percentage of its width. */
	x: (day: IsoDay) => number;
	/** The day at a percentage across the plot, kept inside the domain. */
	day: (x: number) => IsoDay;
	/** A day moved by whole months, kept inside the domain. */
	step: (day: IsoDay, months: number) => IsoDay;
	ticks: Tick[];
};

const toDate = (day: IsoDay) => new Date(`${day}T00:00:00Z`);

const toDay = (date: Date): IsoDay => date.toISOString().slice(0, 10);

/** Whole days from `from` to `to`, negative when `to` comes first. */
export const daysBetween = (from: IsoDay, to: IsoDay) => utcDay.count(toDate(from), toDate(to));

/**
 * A UTC time scale over every day given, widened to whole years. Positions are percentages rather than pixels, so a
 * chart prerendered at build fits any width with no script and no measuring, and nothing shifts when it hydrates.
 */
export const timeScale = (days: IsoDay[], labelEvery = 5): TimeScale => {
	const sorted = days.toSorted();
	const first = sorted.at(0);
	const last = sorted.at(-1);

	if (first === undefined || last === undefined) throw new Error('timeScale needs at least one day');

	const scale = scaleUtc()
		.domain([toDate(first), toDate(last)])
		.range([0, 100])
		.nice(utcYear)
		.clamp(true);
	const [start, end] = scale.domain().map(toDay);
	const clamp = (day: IsoDay) => (day < start ? start : day > end ? end : day);
	// Three decimals is a hundredth of a pixel on a 10,000px plot, and keeps the prerendered markup short.
	const x = (day: IsoDay) => Math.round(scale(toDate(day)) * 1000) / 1000;

	return {
		domain: [start, end],
		x,
		day: (at) => toDay(utcDay.floor(scale.invert(at))),
		step: (day, months) => clamp(toDay(utcMonth.offset(toDate(day), months))),
		ticks: scale.ticks(utcYear).map((date) => {
			const year = date.getUTCFullYear();

			return { day: toDay(date), x: x(toDay(date)), label: year % labelEvery === 0 ? String(year) : undefined };
		})
	};
};
