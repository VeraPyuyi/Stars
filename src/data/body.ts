/*
 * Community bodies: one JSON file per object in bodies/, described by
 * schema/body.schema.json (see CONTRIBUTING.md). This module holds their TypeScript
 * shape and the checks that go beyond the schema. It imports nothing but the
 * validator, so `npm run validate` can run it with plain Node.
 */
import { validate, type Schema, type SchemaError } from './validate.ts';

export type BodyKind = 'star' | 'planet' | 'pulsar' | 'blackhole';

export interface BodyCompanion {
  name: string;
  orbitRadius: number;
  scale: number;
  periodDays: number;
  params?: Record<string, number | string>;
}

/** What a file in bodies/ contains (the schema guarantees this shape once valid). */
export interface BodyFile {
  id: string;
  name: string;
  short?: string;
  kind: BodyKind;
  distanceLy?: number;
  orbit?: { au: number; years: number };
  radius?: number;
  scale?: number;
  rotationHours?: number;
  inclination?: number;
  params?: Record<string, number | string | boolean>;
  facts: [string, string][];
  note?: string;
  companions?: BodyCompanion[];
  author?: string;
  sources?: string[];
}

/** Stars bigger than this (in solar radii) are drawn at this size (the tour uses it too). */
export const STAR_CAP = 12;

export interface BodyReport {
  file: string;
  errors: SchemaError[];
}

/**
 * Check every body file: the schema, then what a schema cannot say (the id matches the
 * file name and is not taken, planets circle outside their star). Returns the valid
 * bodies and a report per file that has errors.
 */
export function checkBodies(
  files: { file: string; data: unknown }[],
  schema: Schema,
  takenIds: Iterable<string>,
): { bodies: BodyFile[]; reports: BodyReport[] } {
  const taken = new Set(takenIds);
  const bodies: BodyFile[] = [];
  const reports: BodyReport[] = [];
  for (const { file, data } of files) {
    const errors = validate(data, schema);
    if (!errors.length) {
      const b = data as BodyFile;
      const base = file.replace(/^.*\//, '').replace(/\.json$/, '');
      if (b.id !== base) errors.push({ path: 'id', message: `必须与文件名一致：应为 "${base}"` });
      if (taken.has(b.id)) errors.push({ path: 'id', message: `"${b.id}" 已被其他天体使用` });
      const drawn = Math.min(b.radius ?? 1, STAR_CAP);
      (b.companions ?? []).forEach((c, i) => {
        if (c.orbitRadius < drawn * 1.3) {
          errors.push({ path: `companions[${i}].orbitRadius`, message: `要大于恒星画出来的半径的 1.3 倍（${(drawn * 1.3).toFixed(2)}）` });
        }
      });
      if (!errors.length) {
        taken.add(b.id);
        bodies.push(b);
      }
    }
    if (errors.length) reports.push({ file, errors });
  }
  return { bodies, reports };
}

export const formatReport = (r: BodyReport) =>
  `${r.file}\n${r.errors.map((e) => `  · ${e.path || '(根)'}: ${e.message}`).join('\n')}`;
