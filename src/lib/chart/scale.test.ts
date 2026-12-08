import { describe, expect, it } from 'vitest';
import { daysBetween, timeScale } from './scale.ts';

describe('timeScale', () => {
	const scale = timeScale(['2024-04-24', '2012-06-25', '2027-04-30']);

	it('widens the days given to whole years', () => {
		expect(scale.domain).toEqual(['2012-01-01', '2028-01-01']);
	});

	it('places days as percentages across the plot', () => {
		expect(scale.x('2012-01-01')).toBe(0);
		expect(scale.x('2028-01-01')).toBe(100);
		expect(scale.x('2020-01-01')).toBeCloseTo(50, 1);
		// Rounded to three decimals, so prerendered markup stays short.
		expect(String(scale.x('2024-04-24')).split('.')[1]?.length ?? 0).toBeLessThanOrEqual(3);
	});

	it('turns a position back into the day under it, inside the domain', () => {
		expect(scale.day(0)).toBe('2012-01-01');
		expect(scale.day(scale.x('2024-04-24'))).toBe('2024-04-24');
		expect(scale.day(-20)).toBe('2012-01-01');
		expect(scale.day(140)).toBe('2028-01-01');
	});

	it('steps by whole months and stops at either end', () => {
		expect(scale.step('2024-04-24', 1)).toBe('2024-05-24');
		expect(scale.step('2024-04-24', -12)).toBe('2023-04-24');
		expect(scale.step('2012-03-01', -6)).toBe('2012-01-01');
		expect(scale.step('2027-10-01', 6)).toBe('2028-01-01');
	});

	it('ticks every year and labels every fifth', () => {
		expect(scale.ticks).toHaveLength(17);
		expect(scale.ticks.at(0)).toEqual({ day: '2012-01-01', x: 0 });
		expect(scale.ticks.filter((tick) => tick.label).map((tick) => tick.label)).toEqual(['2015', '2020', '2025']);
		expect(timeScale(['2012-06-25', '2027-04-30'], 2).ticks.filter((tick) => tick.label)).toHaveLength(9);
	});

	it('needs at least one day', () => {
		expect(() => timeScale([])).toThrow('at least one day');
		expect(timeScale(['2026-12-07']).domain).toEqual(['2026-01-01', '2027-01-01']);
	});
});

describe('daysBetween', () => {
	it('counts whole days either way', () => {
		expect(daysBetween('2026-12-07', '2027-04-30')).toBe(144);
		expect(daysBetween('2027-04-30', '2026-12-07')).toBe(-144);
		expect(daysBetween('2026-12-07', '2026-12-07')).toBe(0);
	});
});
