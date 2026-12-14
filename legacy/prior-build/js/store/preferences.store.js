import { readStorage, writeStorage } from '../utils/storage.js';

const KEY = 'book-heaven-preferences';

/** Read the visitor's optional local demo preferences. */
export function getPreferences() {
  const preferences = readStorage(KEY, { genre_ids: [] });
  return preferences && Array.isArray(preferences.genre_ids) ? preferences : { genre_ids: [] };
}

/** Save local demo preferences without sending them to a server. */
export function savePreferences(preferences) {
  const safeValue = { genre_ids: Array.isArray(preferences.genre_ids) ? preferences.genre_ids : [] };
  writeStorage(KEY, safeValue);
  return safeValue;
}
