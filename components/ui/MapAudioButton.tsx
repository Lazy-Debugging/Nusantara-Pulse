'use client';

import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface MapAudioButtonProps {
  embedded?: boolean;
}

export function MapAudioButton({ embedded = false }: MapAudioButtonProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userMutedRef = useRef<boolean>(false);
  const [playing, setPlaying] = useState<boolean>(false);

  useEffect(() => {
    const audio = new Audio('/audio/background-peta.mpeg');
    audio.loop = true;
    audio.volume = 0.35;
    audio.preload = 'auto';
    audioRef.current = audio;

    const tryPlay = () => {
      if (userMutedRef.current) return;
      audio
        .play()
        .then(() => {
          setPlaying(true);
        })
        .catch(() => {
          setPlaying(false);
        });
    };

    tryPlay();

    const unlockOnGesture = () => {
      if (!userMutedRef.current && audio.paused) {
        tryPlay();
      }
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };

    window.addEventListener('pointerdown', unlockOnGesture);
    window.addEventListener('keydown', unlockOnGesture);

    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    };
  }, []);

  const handleToggle = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (playing) {
      userMutedRef.current = true;
      audio.pause();
      setPlaying(false);
    } else {
      userMutedRef.current = false;
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={playing ? 'Bisukan musik latar' : 'Putar musik latar'}
      aria-label={playing ? 'Bisukan musik latar' : 'Putar musik latar'}
      className={
        embedded
          ? 'inline-flex h-7 w-7 items-center justify-center rounded-full text-[#285943] transition-colors hover:bg-[#DDF2D7] focus:outline-none focus:ring-2 focus:ring-[#42B883] sm:h-8 sm:w-8'
          : 'island-pill pointer-events-auto inline-flex h-9 w-9 items-center justify-center text-[#285943] hover:border-[#42B883] focus:outline-none focus:ring-2 focus:ring-[#42B883]'
      }
    >
      {playing ? (
        <Volume2 className="h-4 w-4 text-[#42B883]" aria-hidden="true" />
      ) : (
        <VolumeX className="h-4 w-4 text-[#527C63]" aria-hidden="true" />
      )}
    </button>
  );
}
