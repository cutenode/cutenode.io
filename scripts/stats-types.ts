/**
 * Writes src/lib/stats/types.gen.ts from schemas.json beside it. With STATS_API set (`http://localhost:8787` for a
 * local `wrangler dev`, or `https://stats.cutenode.io`), it refreshes schemas.json from that API first.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { compileTypes, fetchSchemas, schemasSchema } from './lib/stats-types.ts';

const dir = join(import.meta.dirname, '../src/lib/stats');
const schemasFile = join(dir, 'schemas.json');
const api = process.env.STATS_API;

if (api) writeFileSync(schemasFile, `${JSON.stringify(await fetchSchemas(api), null, '\t')}\n`);

const schemas = schemasSchema.parse(JSON.parse(readFileSync(schemasFile, 'utf8')));

writeFileSync(join(dir, 'types.gen.ts'), await compileTypes(schemas));
console.log(`${Object.keys(schemas).length} metric types written${api ? ` from ${api}` : ''}`);
