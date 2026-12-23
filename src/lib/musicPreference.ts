const STORAGE_KEY = 'lari-tree-music';

// The player would cover the tree on a phone held sideways, so there it waits to be asked for
const SIDEWAYS_PHONE = '(orientation: landscape) and (max-height: 31rem)';

/** Music starts on, unless this visitor turned it off before. */
export function getInitialMusicOn(): boolean {
  if (window.matchMedia(SIDEWAYS_PHONE).matches) return false;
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
