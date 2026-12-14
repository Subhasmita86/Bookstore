import { readStorage, writeStorage } from '../utils/storage.js';

const KEY = 'book-heaven-recently-viewed';

/** Record a book slug and retain the ten most recently viewed items. */
export function recordRecentlyViewed(slug) {
  const current = readStorage(KEY, []);
  const next = [slug, ...(Array.isArray(current) ? current.filter((item) => item !== slug) : [])].slice(0, 10);
  writeStorage(KEY, next);
  return next;
}

/** Return recently viewed slugs in most-recent-first order. */
export function getRecentlyViewed() {
  const current = readStorage(KEY, []);
  return Array.isArray(current) ? current.filter((item) => typeof item === 'string') : [];
}
