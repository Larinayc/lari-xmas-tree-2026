import { useEffect, useRef } from 'react';
import { loadSpotifyApi, type SpotifyController } from '../lib/spotifyEmbed';

const PLAYLIST_URI = 'spotify:playlist:37i9dQZF1DWYK8AUzwi00m';

// Events that browsers accept as permission to play sound
const GESTURES = ['pointerup', 'keydown'] as const;

interface MusicPlayerProps {
  /** Called when Spotify can't be reached, for example behind an ad blocker */
  onUnavailable: () => void;
  className?: string;
}

/**
 * Spotify's own small player. It plays as soon as the browser allows sound: right away
 * if possible, otherwise at the visitor's first tap or key press anywhere on the page.
 * Spotify's terms don't allow hiding or covering it, so removing it is how music stops.
 */
export function MusicPlayer({ onUnavailable, className = '' }: MusicPlayerProps) {
  const holderRef = useRef<HTMLDivElement>(null);
  const onUnavailableRef = useRef(onUnavailable);
  useEffect(() => {
    onUnavailableRef.current = onUnavailable;
  });

  useEffect(() => {
    const holder = holderRef.current;
    if (!holder) return;
    let cancelled = false;
    let controller: SpotifyController | null = null;
    let isReady = false;

    const tryToPlay = () => {
      if (isReady) controller?.play();
    };
    const stopWaitingForGesture = () => {
      GESTURES.forEach((type) => window.removeEventListener(type, tryToPlay, true));
    };
    GESTURES.forEach((type) => window.addEventListener(type, tryToPlay, true));

    loadSpotifyApi()
      .then((api) => {
        if (cancelled) return;
        // Spotify replaces this element with its iframe, so keep it out of React's hands
        const slot = document.createElement('div');
        holder.append(slot);
        api.createController(slot, { uri: PLAYLIST_URI, width: '100%', height: 80 }, (created) => {
          if (cancelled) {
            created.destroy();
            return;
          }
          controller = created;
          created.addListener('ready', () => {
            isReady = true;
            tryToPlay();
          });
          created.addListener('playback_update', ({ data }) => {
            // Once it has really played, a pause is the visitor's choice
            if (!data.isPaused && data.position > 0) stopWaitingForGesture();
          });
        });
      })
      .catch(() => {
        if (!cancelled) onUnavailableRef.current();
      });

    return () => {
      cancelled = true;
      stopWaitingForGesture();
      controller?.destroy();
      holder.replaceChildren();
    };
  }, []);

  return (
    <div
      ref={holderRef}
      role="region"
      aria-label="Background music"
      className={`h-20 overflow-hidden rounded-xl ${className}`}
    />
  );
}
