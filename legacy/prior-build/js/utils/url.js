import { BASE_PATH } from '../config.js';

/** Build an internal URL relative to the current root or pages directory. */
export function siteURL(path, params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const query = search.size ? `?${search}` : '';
  return `${BASE_PATH}${path}${query}`;
}

/** Read all non-empty query values from the current URL. */
export function getQueryParams() {
  return Object.fromEntries(new URLSearchParams(window.location.search));
}
