import { readStorage, writeStorage } from '../utils/storage.js';

const KEY = 'book-heaven-wishlist';

/** Return the saved book identifiers. */
export function getWishlist() {
  const value = readStorage(KEY, []);
  return Array.isArray(value) ? value.filter(Number.isInteger) : [];
}

/** Add or remove a book from the saved list. */
export function toggleWishlist(bookId) {
  const current = getWishlist();
  const updated = current.includes(bookId) ? current.filter((id) => id !== bookId) : [...current, bookId];
  writeStorage(KEY, updated);
  window.dispatchEvent(new CustomEvent('wishlist:change', { detail: updated }));
  return updated;
}
