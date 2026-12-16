import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { compileTypes, fetchSchemas, schemasSchema } from './stats-types.ts';

const dir = join(import.meta.dirname, '../../src/lib/stats');
const snapshot = schemasSchema.parse(JSON.parse(readFileSync(join(dir, 'schemas.json'), 'utf8')));

const HEALTH = { type: 'object', properties: { stars: { type: 'number' } }, required: ['stars'] };

/** A stats API that serves `routes` and 404s everything else. */
const api =
	(routes: Record<string, unknown>): typeof fetch =>
	async (input) => {
		const { pathname } = new URL(input instanceof Request ? input.url : input);

		return pathname in routes ? Response.json(routes[pathname]) : new Response('not found', { status: 404 });
	};

describe('compileTypes', () => {
	it('matches the checked-in types, so schemas.json and types.gen.ts never drift apart', async () => {
		expect(await compileTypes(snapshot)).toBe(readFileSync(join(dir, 'types.gen.ts'), 'utf8'));
	});

	it('names a type per metric and quotes ids that need it', async () => {
		const types = await compileTypes({ 'docs-coverage@2': HEALTH, 'health@1': HEALTH });

		expect(types).toContain('export interface DocsCoverage {\n\tstars: number;\n}');
		expect(types).toContain("\t'docs-coverage': DocsCoverage;\n\thealth: Health;");
	});
});

describe('fetchSchemas', () => {
	it('reads every schema the index lists, sorted by key', async () => {
		const schemas = await fetchSchemas(
			'http://localhost:8787',
			api({
				'/v1/schemas': { 'waiting@1': '/v1/schemas/waiting@1.json', 'health@1': '/v1/schemas/health@1.json' },
				'/v1/schemas/health@1.json': HEALTH,
				'/v1/schemas/waiting@1.json': { type: 'object' }
			})
		);

		expect(Object.keys(schemas)).toEqual(['health@1', 'waiting@1']);
		expect(schemas['health@1']).toEqual(HEALTH);
	});

	it('fails on a schema the API does not serve', async () => {
		const fetcher = api({ '/v1/schemas': { 'health@1': '/v1/schemas/health@1.json' } });

		await expect(fetchSchemas('http://localhost:8787', fetcher)).rejects.toThrow(
			'/v1/schemas/health@1.json: the stats API answered 404'
		);
	});
});
