function reportStorageIssue(key, message) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('store:error', { detail: { key, message } }));
  }
}

/** Read JSON from local storage, recovering from unavailable or malformed values. */
export function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    reportStorageIssue(key, 'Saved browser data could not be read and was reset.');
    try {
      window.localStorage.removeItem(key);
    } catch {
      reportStorageIssue(key, 'Browser storage is unavailable in this session.');
    }
    return fallback;
  }
}

/** Write JSON to local storage and report storage failures to the application. */
export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    reportStorageIssue(key, 'Your browser could not save this change.');
    return false;
  }
}
