import { describe, expect, it } from 'vitest';
import { dataModel } from './data.ts';
import { HEALTH, WAITING } from './fixtures.ts';

describe('dataModel', () => {
	const waiting = dataModel('waiting', 1);

	it("reads data that matches the API's schema for that version", () => {
		expect(waiting(WAITING)).toEqual(WAITING);
	});

	it("is null for data that doesn't match, so the panel says it couldn't load", () => {
		expect(waiting(HEALTH)).toBeNull();
		expect(waiting({ items: [{ ...WAITING.items[0], age_days: 'a month' }] })).toBeNull();
		expect(waiting(null)).toBeNull();
	});

	it('fails the build for a version schemas.json does not have', () => {
		expect(() => dataModel('waiting', 2)).toThrow('schemas.json has no waiting@2; run pnpm stats:types');
	});
});
