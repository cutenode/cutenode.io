import { z } from './zod.ts';
import schemas from './schemas.json';
import type { MetricData } from './types.gen.ts';

// A JSON import types every `type` as any string, so the snapshot is read as the JSON Schemas it holds.
const jsonSchema = z.custom<z.core.JSONSchema.JSONSchema>((value) => typeof value === 'object' && value !== null);

/**
 * A reader for one version of a metric's data, checked against the API's own JSON Schema for it (the schemas.json
 * snapshot). It gives the data typed, or null when the data doesn't match, so a custom panel never draws a shape it
 * wasn't written for. A version the snapshot doesn't have is a bug in the panel, so it fails the build.
 */
export const dataModel = <Id extends keyof MetricData>(id: Id, version: number) => {
	const json = Object.entries(schemas).find(([key]) => key === `${id}@${version}`)?.[1];

	if (!json) throw new Error(`schemas.json has no ${id}@${version}; run pnpm stats:types`);

	const schema = z.fromJSONSchema(jsonSchema.parse(json));
	// The schema is the one types.gen.ts was generated from, so what it accepts has the generated type.
	const matches = (data: unknown): data is MetricData[Id] => schema.safeParse(data).success;

	return (data: unknown) => (matches(data) ? data : null);
};
