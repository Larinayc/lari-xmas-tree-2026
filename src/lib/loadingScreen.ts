const FADE_MS = 700; // Same as the transition in index.html

/** Fades out the loading screen that index.html shows until the tree is drawn. */
export function hideLoadingScreen(): void {
  const screen = document.getElementById('loading-screen');
  if (!screen || screen.classList.contains('is-done')) return;
  screen.classList.add('is-done');
  window.setTimeout(() => screen.remove(), FADE_MS);
}
