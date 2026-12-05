/*
 * A small JSON Schema validator for the subset used by schema/body.schema.json
 * (type, enum, const, ranges, lengths, pattern, properties, required,
 * additionalProperties, items, allOf / oneOf / if-then, local $ref, boolean schemas).
 * The schema file is the single source of truth: the app (when loading bodies/*.json)
 * and `npm run validate` both check against it with this code.
 *
 * Plain, type-strippable TypeScript with no imports, so Node can run it directly.
 */

export type Schema = boolean | { [k: string]: unknown };

export interface SchemaError {
  /** Where in the document, e.g. "params.temp" or "facts[2][0]". */
  path: string;
  message: string;
}

const typeOf = (v: unknown): string =>
  v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v;

const matchesType = (v: unknown, t: string) =>
  t === 'number' ? typeof v === 'number' && Number.isFinite(v) : t === 'integer' ? Number.isInteger(v) : typeOf(v) === t;

const join = (path: string, key: string | number) =>
  typeof key === 'number' ? `${path}[${key}]` : path ? `${path}.${key}` : key;

export function validate(value: unknown, schema: Schema, root: Schema = schema, path = ''): SchemaError[] {
  if (schema === true) return [];
  if (schema === false) return [{ path, message: '这个字段对该类天体不可用' }];
  const s = schema as Record<string, any>;
  if (typeof s.$ref === 'string') {
    const target = s.$ref.replace(/^#\//, '').split('/').reduce((o: any, k: string) => o?.[k], root);
    if (target === undefined) throw new Error(`schema: unresolved $ref ${s.$ref}`);
    return validate(value, target, root, path);
  }
  const errors: SchemaError[] = [];
  const err = (message: string, at = path) => errors.push({ path: at, message });

  if (typeof s.type === 'string' && !matchesType(value, s.type)) {
    err(`应为 ${s.type}，实际是 ${typeOf(value)}`);
    return errors;
  }
  if (Array.isArray(s.enum) && !s.enum.includes(value)) err(`只能是 ${s.enum.map((x: unknown) => JSON.stringify(x)).join(' / ')}`);
  if ('const' in s && value !== s.const) err(`应为 ${JSON.stringify(s.const)}`);

  if (typeof value === 'number') {
    if (typeof s.minimum === 'number' && value < s.minimum) err(`不能小于 ${s.minimum}`);
    if (typeof s.maximum === 'number' && value > s.maximum) err(`不能大于 ${s.maximum}`);
  }
  if (typeof value === 'string') {
    const n = [...value].length;
    if (typeof s.minLength === 'number' && n < s.minLength) err(`至少 ${s.minLength} 个字符`);
    if (typeof s.maxLength === 'number' && n > s.maxLength) err(`最多 ${s.maxLength} 个字符`);
    if (typeof s.pattern === 'string' && !new RegExp(s.pattern, 'u').test(value)) {
      err(s.pattern === '^[^<>]*$' ? '不能包含 < 或 >（只能写纯文本）' : `格式不符合 ${s.pattern}`);
    }
  }
  if (Array.isArray(value)) {
    if (typeof s.minItems === 'number' && value.length < s.minItems) err(`至少 ${s.minItems} 项`);
    if (typeof s.maxItems === 'number' && value.length > s.maxItems) err(`最多 ${s.maxItems} 项`);
    if (s.items !== undefined) value.forEach((v, i) => errors.push(...validate(v, s.items, root, join(path, i))));
  }
  if (typeOf(value) === 'object') {
    const obj = value as Record<string, unknown>;
    for (const k of (s.required as string[] | undefined) ?? []) if (!(k in obj)) err(`缺少必填字段 ${k}`, join(path, k));
    const props = (s.properties ?? {}) as Record<string, Schema>;
    for (const [k, v] of Object.entries(obj)) {
      if (k in props) errors.push(...validate(v, props[k], root, join(path, k)));
      else if (s.additionalProperties === false) err('未知字段（拼写错了，或不属于这一类天体）', join(path, k));
    }
  }

  for (const sub of (s.allOf as Schema[] | undefined) ?? []) errors.push(...validate(value, sub, root, path));
  if (Array.isArray(s.oneOf)) {
    const ok = s.oneOf.filter((sub: Schema) => validate(value, sub, root, path).length === 0).length;
    if (ok !== 1) err(s.oneOf.every((o: any) => Array.isArray(o.required))
      ? `${s.oneOf.map((o: any) => o.required.join('+')).join(' 和 ')} 必须且只能填一个`
      : `必须恰好符合 oneOf 中的一项（现在符合 ${ok} 项）`);
  }
  if (s.if !== undefined && validate(value, s.if, root, path).length === 0 && s.then !== undefined) {
    errors.push(...validate(value, s.then, root, path));
  }
  return errors;
}
