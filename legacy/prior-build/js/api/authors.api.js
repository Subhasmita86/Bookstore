import { apiRequest } from './client.js';

/** Return authors from the local seed data in REST list response shape. */
export async function getAuthors(query = '') {
  return apiRequest('authors/', {
    mock: async () => {
      const response = await fetch(new URL('../../../data/authors.json', import.meta.url));
      if (!response.ok) throw new Error('Could not load author data.');
      const authors = await response.json();
      const search = query.trim().toLocaleLowerCase();
      const results = search ? authors.filter((author) => author.name.toLocaleLowerCase().includes(search)) : authors;
      return { results, count: results.length, next: null, previous: null };
    },
  });
}
