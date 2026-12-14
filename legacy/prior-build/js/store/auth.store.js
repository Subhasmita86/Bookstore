import { readStorage, writeStorage } from '../utils/storage.js';

const KEY = 'book-heaven-auth';

/** Return the current mock user without exposing any stored password field. */
export function getCurrentUser() {
  const user = readStorage(KEY, null);
  if (!user || typeof user.email !== 'string') return null;
  const { password_hash, ...safeUser } = user;
  return safeUser;
}

/** Read the stored mock auth record for local password comparison. */
export function getStoredAuthRecord() {
  const user = readStorage(KEY, null);
  return user && typeof user.email === 'string' ? user : null;
}

/** Store a demo user session in this browser. */
export function setCurrentUser(user) {
  const saved = writeStorage(KEY, user);
  if (saved) window.dispatchEvent(new CustomEvent('auth:change', { detail: getCurrentUser() }));
  return saved;
}

/** Clear the local demo session. */
export function clearCurrentUser() {
  writeStorage(KEY, null);
  window.dispatchEvent(new CustomEvent('auth:change', { detail: null }));
}
