import { describe, expect, it } from 'vitest';
import { ALL_ENDED, LATEST, TODAY } from './fixtures.ts';
import {
	featured,
	lineName,
	phaseAt,
	phaseName,
	phaseSpans,
	status,
	summary,
	type ReleaseLine
} from './release-lines.ts';

const line = (id: string) => {
	const found = LATEST.lines.find((candidate) => candidate.id === id);

	if (!found) throw new Error(`no ${id} in the fixture`);

	return found;
};

describe('phaseSpans', () => {
	it('runs each phase until the next one starts, and the last until the end', () => {
		expect(phaseSpans(line('v22'))).toEqual([
			{ phase: 'current', from: '2024-04-24', to: '2024-10-29' },
			{ phase: 'lts', from: '2024-10-29', to: '2025-10-21' },
			{ phase: 'maintenance', from: '2025-10-21', to: '2027-04-30' }
		]);
	});

	it('starts at alpha when a line has one, and skips phases a line never has', () => {
		expect(phaseSpans(line('v27')).map(({ phase }) => phase)).toEqual(['alpha', 'current', 'lts']);
		expect(phaseSpans(line('v25')).map(({ phase }) => phase)).toEqual(['current', 'maintenance']);
		expect(phaseSpans(line('v0.12'))).toEqual([{ phase: 'current', from: '2015-02-06', to: '2016-12-31' }]);
	});
});

describe('phaseAt', () => {
	it.each([
		['v27', 'alpha'],
		['v26', 'lts'],
		['v25', 'end'],
		['v24', 'maintenance'],
		['v22', 'maintenance'],
		['v20', 'end']
	])(`puts %s in %s on ${TODAY}`, (id, phase) => {
		expect(phaseAt(line(id), TODAY)).toBe(phase);
	});

	it('changes phase on the day a phase starts, and ends on the end day', () => {
		expect(phaseAt(line('v22'), '2024-10-28')).toBe('current');
		expect(phaseAt(line('v22'), '2024-10-29')).toBe('lts');
		expect(phaseAt(line('v22'), '2027-04-29')).toBe('maintenance');
		expect(phaseAt(line('v22'), '2027-04-30')).toBe('end');
	});

	it("says a line isn't out before its first day", () => {
		expect(phaseAt(line('v27'), '2026-10-27')).toBe('upcoming');
	});
});

describe('phaseName', () => {
	it('calls maintenance LTS only on lines that had LTS', () => {
		expect(phaseName(line('v22'), 'maintenance')).toBe('maintenance LTS');
		expect(phaseName(line('v25'), 'maintenance')).toBe('maintenance');
		expect(phaseName(line('v22'), 'lts')).toBe('active LTS');
		expect(phaseName(line('v22'), 'upcoming')).toBe('not out yet');
	});
});

describe('lineName', () => {
	it('adds the codename when there is one', () => {
		expect(lineName(line('v22'))).toBe('v22 Jod');
		expect(lineName(line('v27'))).toBe('v27');
	});
});

describe('status', () => {
	it('says how long the current phase has left', () => {
		expect(status(line('v22'), TODAY)).toBe('maintenance LTS until apr 30, 2027 (144 days)');
		expect(status(line('v27'), TODAY)).toBe('alpha until apr 22, 2027 (136 days)');
		expect(status(line('v26'), '2028-04-29')).toBe('maintenance LTS until apr 30, 2029 (366 days)');
		expect(status(line('v22'), '2027-04-29')).toBe('maintenance LTS until apr 30, 2027 (1 day)');
	});

	it('says when a line ended, or when it comes out', () => {
		expect(status(line('v20'), TODAY)).toBe('end of life since apr 30, 2026');
		expect(status(line('v27'), '2026-01-01')).toBe('out oct 28, 2026 (300 days)');
	});
});

describe('featured', () => {
	it('picks the active LTS line', () => {
		expect(featured(LATEST.lines, TODAY)).toBe('v26');
	});

	it('falls back to the newest line in maintenance, then current, then the newest line', () => {
		const withoutLts = LATEST.lines.filter(({ id }) => id !== 'v26');

		expect(featured(withoutLts, TODAY)).toBe('v24');
		expect(featured(LATEST.lines, '2016-12-01')).toBe('v6');
		expect(featured([line('v25')], '2025-11-01')).toBe('v25');
		expect(featured([line('v27')], TODAY)).toBe('v27');
		expect(featured(ALL_ENDED.lines, ALL_ENDED.today)).toBe('v27');
		expect(featured([], TODAY)).toBeUndefined();
	});
});

describe('summary', () => {
	it('says what each supported line is doing, then counts the rest', () => {
		expect(summary(LATEST.lines, TODAY)).toBe(
			'on dec 7, 2026, v26 Lithium is in active LTS, v24 Krypton and v22 Jod are in maintenance, and v27 is in alpha. 23 lines have reached end of life.'
		);
	});

	it('reads right with one line, none ended, or none supported', () => {
		const v22: ReleaseLine = line('v22');

		expect(summary([v22], '2024-05-01')).toBe('on may 1, 2024, v22 Jod is current.');
		expect(summary([line('v27'), v22], '2024-05-01')).toBe("on may 1, 2024, v22 Jod is current. 1 line isn't out yet.");
		expect(summary([v22], '2027-05-01')).toBe('on may 1, 2027, no line is supported. 1 line has reached end of life.');
		expect(summary(LATEST.lines, '2016-01-01')).toBe(
			"on jan 1, 2016, v4 Argon is in active LTS and v5, v0.12, and v0.10 are current. 1 line has reached end of life. 22 lines aren't out yet."
		);
		expect(summary([], TODAY)).toBe('on dec 7, 2026, no line is supported.');
	});
});
