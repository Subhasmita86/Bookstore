import { API_BASE_URL, BASE_PATH, USE_MOCK_API } from '../config.js';

/** Send a JSON request to the future Django API, or resolve local mock data. */
export async function apiRequest(path, { method = 'GET', body, mock } = {}) {
  if (USE_MOCK_API) {
    if (typeof mock !== 'function') {
      throw new Error(`No mock API handler was provided for ${path}.`);
    }
    await new Promise((resolve) => window.setTimeout(resolve, 150 + Math.random() * 250));
    return mock();
  }

  const response = await fetch(new URL(`${BASE_PATH}${API_BASE_URL}${path}`, window.location.href), {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    throw new Error(`API request failed (${response.status} ${response.statusText}).`);
  }
  return response.json();
}
