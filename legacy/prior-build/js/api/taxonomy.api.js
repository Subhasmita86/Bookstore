import { apiRequest } from './client.js';

async function getList(file, path) {
  return apiRequest(path, {
    mock: async () => {
      const response = await fetch(new URL(`../../../data/${file}.json`, import.meta.url));
      if (!response.ok) throw new Error(`Could not load ${file} data.`);
      const results = await response.json();
      return { results, count: results.length, next: null, previous: null };
    },
  });
}

/** Return the seeded genre list. */
export async function getGenres() {
  return getList('genres', 'genres/');
}

/** Return the seeded theme and niche list. */
export async function getThemes() {
  return getList('themes', 'themes/');
}

/** Return curated book collections. */
export async function getCollections() {
  return getList('collections', 'collections/');
}
