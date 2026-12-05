/*
 * npm run validate: check every bodies/*.json against schema/body.schema.json
 * (the same checks the app runs when it loads them). Runs with plain Node 22.18+.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { checkBodies, formatReport } from '../src/data/body.ts';

const root = new URL('..', import.meta.url);
const read = (p: string) => readFileSync(new URL(p, root), 'utf8');

const schema = JSON.parse(read('schema/body.schema.json'));
// Ids the built-in tour already uses (preset ids in presets.ts / stops.ts).
const builtin = [read('src/data/presets.ts'), read('src/tour/stops.ts')]
  .flatMap((src) => [...src.matchAll(/\bid: '([a-z0-9-]+)'|\bplanet\('([a-z0-9-]+)'/g)].map((m) => m[1] ?? m[2]));

const files = readdirSync(new URL('bodies/', root)).filter((f) => f.endsWith('.json')).sort().map((f) => {
  const file = `bodies/${f}`;
  try {
    return { file, data: JSON.parse(read(file)) as unknown };
  } catch (e) {
    return { file, data: Symbol((e as Error).message) as unknown };
  }
});

let failed = 0;
for (const f of files) {
  if (typeof f.data === 'symbol') {
    console.error(`✗ ${f.file}\n  · JSON 解析失败：${f.data.description}`);
    failed++;
  }
}
const { bodies, reports } = checkBodies(files.filter((f) => typeof f.data !== 'symbol'), schema, builtin);
for (const r of reports) console.error(`✗ ${formatReport(r)}`);
for (const b of bodies) console.log(`✓ bodies/${b.id}.json  ${b.name}`);
failed += reports.length;
if (failed) {
  console.error(`\n${failed} 个文件未通过校验。字段说明见 CONTRIBUTING.md。`);
  process.exit(1);
}
console.log(`\n全部 ${bodies.length} 个天体文件通过校验。`);
