const API_URL = 'https://open.spotify.com/embed/iframe-api/v1';

export interface PlaybackUpdate {
  data: { isPaused: boolean; position: number };
}

export interface SpotifyController {
  play: () => void;
  destroy: () => void;
  addListener: {
    (event: 'ready', callback: () => void): void;
    (event: 'playback_update', callback: (update: PlaybackUpdate) => void): void;
  };
}

interface SpotifyIframeApi {
  createController: (
    element: HTMLElement,
    options: { uri: string; width: string; height: number },
    callback: (controller: SpotifyController) => void
  ) => void;
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: SpotifyIframeApi) => void;
  }
}

let apiPromise: Promise<SpotifyIframeApi> | null = null;

/** Loads Spotify's player script once. Rejects if it is blocked or offline. */
export function loadSpotifyApi(): Promise<SpotifyIframeApi> {
  apiPromise ??= new Promise((resolve, reject) => {
    window.onSpotifyIframeApiReady = resolve;
    const script = document.createElement('script');
    script.src = API_URL;
    script.async = true;
    script.onerror = () => {
      script.remove();
      apiPromise = null; // So turning the music on again retries
      reject(new Error('Could not load the Spotify player'));
    };
    document.head.append(script);
  });
  return apiPromise;
}
