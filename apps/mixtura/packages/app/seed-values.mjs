// Applies Mixtura's own property values (engine data/mixtura/values.json) to
// the converted ingredients. The converter output keeps no value without a
// source of its own; each value here names its source on the ingredient
// (`valueSources`) and an assumption is listed in `assumed`.

/**
 * @param {{ id: string, assumed?: string[], valueSources?: Record<string, object> }[]} ingredients converted ingredients
 * @param {{ id: string, property: string, value: number, evidence: { status: string, source: object } }[]} values property values
 * @returns {object[]} new list, inputs untouched
 */
export function applyValues(ingredients, values) {
  const byId = new Map();
  for (const v of values) {
    const own = byId.get(v.id) ?? [];
    if (own.some((o) => o.property === v.property)) {
      throw new Error(`values.json: ${v.id} ${v.property} is given twice`);
    }
    byId.set(v.id, [...own, v]);
  }
  return ingredients.map((i) => {
    const own = byId.get(i.id);
    if (!own) return i;
    const out = { ...i, valueSources: { ...i.valueSources } };
    const assumed = new Set(i.assumed ?? []);
    for (const v of own) {
      out[v.property] = v.value;
      out.valueSources[v.property] = v.evidence.source;
      if (v.evidence.status.startsWith('assumption')) assumed.add(v.property);
      else assumed.delete(v.property);
    }
    if (assumed.size > 0) out.assumed = [...assumed].sort();
    else delete out.assumed;
    return out;
  });
}
