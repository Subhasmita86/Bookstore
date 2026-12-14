import { apiRequest } from './client.js';
import { getCurrentUser, getStoredAuthRecord, setCurrentUser } from '../store/auth.store.js';

async function mockPasswordHash(password) {
  const bytes = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, '0')).join('');
}

/** Register a local demo account. Its password hash is not a security feature. */
export async function register({ name, email, password }) {
  return apiRequest('auth/register/', {
    method: 'POST',
    body: { name, email },
    mock: async () => {
      if (!name?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '')) || typeof password !== 'string' || password.length < 8) {
        throw new Error('Enter a name, valid email, and password with at least 8 characters.');
      }
      const user = { id: Date.now(), name: name.trim(), email: email.toLowerCase(), password_hash: await mockPasswordHash(password), addresses: [], preferences: { genre_ids: [] } };
      if (!setCurrentUser(user)) throw new Error('Your browser could not save this demo account.');
      return getCurrentUser();
    },
  });
}

/** Sign in to the locally stored demo account. */
export async function login({ email, password }) {
  return apiRequest('auth/login/', {
    method: 'POST',
    body: { email },
    mock: async () => {
      const stored = getStoredAuthRecord();
      if (!stored || typeof email !== 'string' || typeof password !== 'string' || stored.email !== email.toLowerCase() || stored.password_hash !== await mockPasswordHash(password)) {
        throw new Error('The email or password did not match a demo account.');
      }
      return getCurrentUser();
    },
  });
}
