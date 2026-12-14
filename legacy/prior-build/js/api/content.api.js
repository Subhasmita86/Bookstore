import { apiRequest } from './client.js';

/** Return a named local content collection with REST list metadata. */
export async function getContent(name) {
  const supported = new Set(['articles', 'faqs', 'coupons', 'site']);
  if (!supported.has(name)) throw new Error(`Unsupported content collection: ${name}`);
  return apiRequest(`${name}/`, {
    mock: async () => {
      const response = await fetch(new URL(`../../../data/${name}.json`, import.meta.url));
      if (!response.ok) throw new Error(`Could not load ${name} data.`);
      const value = await response.json();
      const results = Array.isArray(value) ? value : [value];
      return { results, count: results.length, next: null, previous: null };
    },
  });
}
