export const MAX_CHARMS_PER_VISITOR = 3;

const STORAGE_KEY = 'lari-tree-my-charms';

/** Ids of the charms this browser has hung. A friendly limit, not a security check. */
export function getMyCharmIds(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [];
  } catch {
    return []; // Storage is blocked in this browser, or the saved value is damaged
  }
}

export function saveMyCharmIds(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Storage is blocked in this browser, so the list lasts until the page closes
  }
}
