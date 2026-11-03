// A small JSON Schema checker for model output from hosts that cannot enforce
// a schema themselves. It covers the keywords the app's schemas use: type,
// enum, const, properties, required, additionalProperties:false, items,
// anyOf/oneOf, min/max, length and pattern. Unknown keywords are ignored.
// Returns the first problem as a short string, or null when the value fits.

const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);
const isType = (v, t) => (t === 'number' ? typeof v === 'number' && Number.isFinite(v) : t === 'integer' ? Number.isInteger(v) : typeOf(v) === t);

export function firstSchemaError(schema, value, path = '$') {
  if (!schema || typeof schema !== 'object') return null;
  if (Array.isArray(schema.anyOf) || Array.isArray(schema.oneOf)) {
    const options = schema.anyOf || schema.oneOf;
    if (!options.some((s) => !firstSchemaError(s, value, path))) return `${path} matches none of the allowed shapes`;
  }
  if ('const' in schema && JSON.stringify(schema.const) !== JSON.stringify(value)) return `${path} must equal ${JSON.stringify(schema.const)}`;
  if (Array.isArray(schema.enum) && !schema.enum.some((e) => JSON.stringify(e) === JSON.stringify(value))) return `${path} must be one of ${JSON.stringify(schema.enum)}`;
  if (schema.type) {
    const types = [].concat(schema.type);
    if (!types.some((t) => isType(value, t))) return `${path} must be ${types.join(' or ')}, got ${typeOf(value)}`;
  }
  if (typeof value === 'number') {
    if (typeof schema.minimum === 'number' && value < schema.minimum) return `${path} must be at least ${schema.minimum}`;
    if (typeof schema.maximum === 'number' && value > schema.maximum) return `${path} must be at most ${schema.maximum}`;
  }
  if (typeof value === 'string') {
    if (typeof schema.minLength === 'number' && value.length < schema.minLength) return `${path} is too short`;
    if (typeof schema.maxLength === 'number' && value.length > schema.maxLength) return `${path} is too long`;
    if (typeof schema.pattern === 'string') {
      let re = null;
      try { re = new RegExp(schema.pattern); } catch { /* an unusable pattern is not the model's fault */ }
      if (re && !re.test(value)) return `${path} does not match the required pattern`;
    }
  }
  if (Array.isArray(value)) {
    if (typeof schema.minItems === 'number' && value.length < schema.minItems) return `${path} needs at least ${schema.minItems} items`;
    if (typeof schema.maxItems === 'number' && value.length > schema.maxItems) return `${path} allows at most ${schema.maxItems} items`;
    if (schema.items && !Array.isArray(schema.items)) {
      for (let i = 0; i < value.length; i++) {
        const e = firstSchemaError(schema.items, value[i], `${path}[${i}]`);
        if (e) return e;
      }
    }
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const k of schema.required || []) if (!(k in value)) return `${path}.${k} is required`;
    const props = schema.properties || {};
    for (const [k, v] of Object.entries(value)) {
      if (Object.hasOwn(props, k)) {
        const e = firstSchemaError(props[k], v, `${path}.${k}`);
        if (e) return e;
      } else if (schema.additionalProperties === false) {
        return `${path}.${k} is not allowed`;
      } else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
        const e = firstSchemaError(schema.additionalProperties, v, `${path}.${k}`);
        if (e) return e;
      }
    }
  }
  return null;
}
