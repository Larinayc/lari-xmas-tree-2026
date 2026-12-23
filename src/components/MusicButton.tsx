import { useEffect, useRef, useState } from 'react';
import { Music, VolumeX } from 'lucide-react';
// Made quieter than the original track, because iPhones ignore volume set from code
import musicUrl from '../assets/christmas-piano.mp3';
import { getSavedMusicOn, saveMusicOn } from '../lib/musicPreference';

// Events that browsers accept as permission to play sound
const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'] as const;

/**
 * Plays the background music on a loop, with a button to turn it off and on.
 * It starts as soon as the browser allows sound: right away if possible, otherwise at the
 * visitor's first tap or key press anywhere on the page.
 */
export function MusicButton({ className = '' }: { className?: string }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const isWantedRef = useRef(getSavedMusicOn());
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const playIfWanted = () => {
      if (isWantedRef.current && audio.paused && !document.hidden) {
        audio.play().catch(() => {
          // Sound isn't allowed yet, so the next tap tries again
        });
      }
    };
    const handleGesture = (e: Event) => {
      // The button decides for itself, or its tap would start the music and stop it again
      if (!buttonRef.current?.contains(e.target as Node)) playIfWanted();
    };
    // Phones would keep playing after the visitor switches apps
    const handleVisibilityChange = () => {
      if (document.hidden) audio.pause();
      else playIfWanted();
    };

    playIfWanted();
    GESTURES.forEach((type) => window.addEventListener(type, handleGesture, true));
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      GESTURES.forEach((type) => window.removeEventListener(type, handleGesture, true));
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      audio.pause();
    };
  }, []);

  const handleToggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const turnOn = audio.paused;
    isWantedRef.current = turnOn;
    saveMusicOn(turnOn);
    if (turnOn) audio.play().catch(() => {});
    else audio.pause();
  };

  const label = isPlaying ? 'Turn music off' : 'Play music';

  return (
    <>
      <audio
        ref={audioRef}
        src={musicUrl}
        loop
        preload="none"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        aria-label={label}
        title={label}
        className={`paper-button inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full text-sm active:scale-95 sm:px-4 ${className}`}
      >
        {isPlaying ? <VolumeX className="h-4 w-4" /> : <Music className="h-4 w-4" />}
        <span className="hidden sm:inline">{label}</span>
      </button>
    </>
  );
}
