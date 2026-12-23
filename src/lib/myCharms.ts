const STORAGE_KEY = 'lari-tree-my-charms';

/** Ids of the charms this visitor added from this browser. */
export function getMyCharmIds(): string[] {
  try {
    const ids: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}
