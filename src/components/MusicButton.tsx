import { useEffect, useRef, useState } from 'react';
import { Music, VolumeX } from 'lucide-react';
import musicUrl from '../assets/christmas-piano.mp3';
import { getSavedMusicOn, saveMusicOn } from '../lib/musicPreference';

// The events iPhones accept as permission to play sound. A swipe doesn't count there, only a tap.
const GESTURES = ['touchend', 'click', 'keydown'] as const;

// Softer on computers. Phones play it at full level: their speakers are weak, and iPhones
// ignore this setting anyway.
const COMPUTER_VOLUME = 0.5;

/**
 * Plays the background music on a loop, with a button to turn it off and on.
 * It starts as soon as the browser allows sound: right away if possible, otherwise at the
 * visitor's first tap or key press anywhere on the page.
 */
export function MusicButton({ className = '' }: { className?: string }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const isWantedRef = useRef(getSavedMusicOn());
  // Whether sound is really playing, not just asked for
  const isPlayingRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const updateIsPlaying = (next: boolean) => {
    isPlayingRef.current = next;
    setIsPlaying(next);
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      audio.volume = COMPUTER_VOLUME;
    }

    const playIfWanted = () => {
      if (isWantedRef.current && !isPlayingRef.current && !document.hidden) {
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
    const turnOn = !isPlaying;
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
        onPlaying={() => updateIsPlaying(true)}
        onPause={() => updateIsPlaying(false)}
      />
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        aria-label={label}
        title={label}
        className={`paper-button inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full text-sm active:scale-95 sm:px-4 ${isPlaying ? '' : 'px-4 max-sm:short:px-0'} ${className}`}
      >
        {isPlaying ? <VolumeX className="h-4 w-4" /> : <Music className="h-4 w-4" />}
        {/* Phones have room for the words only until the music plays */}
        <span className={isPlaying ? 'hidden sm:inline' : 'max-sm:short:hidden'}>{label}</span>
      </button>
    </>
  );
}
