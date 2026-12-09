// Small localStorage helpers that never throw (private mode, blocked storage, etc.).


/**
 * @description
 * Loads a value from local storage, merging it with a fallback object if necessary.
 * Never throws.
 * 
 * @param {string} key - The key to load from local storage.
 * @param {Object} fallback - The fallback object to merge with the loaded value.
 * @returns {Object} The loaded value merged with the fallback object.
 */
export function load(key, fallback) {
  try {
    // Attempt to load the raw value from local storage.
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback; // Return the fallback object if loading fails.
  }
}

/**
 * @description
 * Saves a value to local storage, removing it if the value is null.
 * Never throws.
 * 
 * @param {string} key - The key to save to local storage.
 * @param {Object|null} value - The value to save, or null to remove the key.
 */
export function save(key, value) {
  try {
    // Attempt to save the value to local storage.
    // Check if the value is null and remove the key if so.
    // If the value is null, remove the key from local storage.
    if (value === null) localStorage.removeItem(key);
    // Otherwise, save the value to local storage.
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}
