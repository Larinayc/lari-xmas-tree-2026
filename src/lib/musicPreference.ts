const STORAGE_KEY = 'lari-tree-music';

/** Music starts on, unless this visitor turned it off before. */
export function getSavedMusicOn(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true; // Storage is blocked in this browser
  }
}

export function saveMusicOn(isOn: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, isOn ? 'on' : 'off');
  } catch {
    // Storage is blocked in this browser, so the choice lasts until the page closes
  }
}
