'use client';

import { useEffect, useRef, useState } from 'react';
import { Volume1, Volume2, VolumeX } from 'lucide-react';

const STORAGE_VOLUME_KEY = 'np_map_audio_volume';
const DEFAULT_VOLUME = 0.35;

interface MapAudioButtonProps {
  embedded?: boolean;
  onOpen?: () => void;
}

export function MapAudioButton({ embedded = false, onOpen }: MapAudioButtonProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userMutedRef = useRef<boolean>(false);
  const lastNonZeroVolumeRef = useRef<number>(DEFAULT_VOLUME);

  const [playing, setPlaying] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(DEFAULT_VOLUME);
  const [open, setOpen] = useState<boolean>(false);

  useEffect(() => {
    let initialVolume = DEFAULT_VOLUME;
    try {
      const saved = window.localStorage.getItem(STORAGE_VOLUME_KEY);
      if (saved !== null) {
        const parsed = Number.parseFloat(saved);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
          initialVolume = parsed;
        }
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }

    if (initialVolume > 0) {
      lastNonZeroVolumeRef.current = initialVolume;
    } else {
      userMutedRef.current = true;
    }

    const audio = new Audio('/audio/background-peta.mpeg');
    audio.loop = true;
    audio.volume = initialVolume;
    audio.preload = 'auto';
    audioRef.current = audio;

    // Sinkronkan state volume tersimpan secara asinkron agar tidak memicu lint set-state-in-effect
    const syncTimer = window.setTimeout(() => {
      setVolume(initialVolume);
    }, 0);

    const tryPlay = () => {
      if (userMutedRef.current || audio.volume <= 0) return;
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
      if (!userMutedRef.current && audio.volume > 0 && audio.paused) {
        tryPlay();
      }
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };

    window.addEventListener('pointerdown', unlockOnGesture);
    window.addEventListener('keydown', unlockOnGesture);

    return () => {
      window.clearTimeout(syncTimer);
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    const handlePointerDownOutside = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDownOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDownOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const persistVolume = (val: number) => {
    try {
      window.localStorage.setItem(STORAGE_VOLUME_KEY, String(val));
    } catch {
      // Abaikan jika penyimpanan dibatasi
    }
  };

  const handleToggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (playing && volume > 0) {
      userMutedRef.current = true;
      audio.pause();
      setPlaying(false);
    } else {
      const restored =
        volume > 0 ? volume : Math.max(0.15, lastNonZeroVolumeRef.current);
      lastNonZeroVolumeRef.current = restored;
      audio.volume = restored;
      setVolume(restored);
      persistVolume(restored);
      userMutedRef.current = false;
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
  };

  const handleVolumeChange = (percent: number) => {
    const clampedPercent = Math.min(100, Math.max(0, Math.round(percent)));
    const nextVol = clampedPercent / 100;
    const audio = audioRef.current;

    setVolume(nextVol);
    persistVolume(nextVol);

    if (nextVol > 0) {
      lastNonZeroVolumeRef.current = nextVol;
    }

    if (!audio) return;
    audio.volume = nextVol;

    if (nextVol === 0) {
      userMutedRef.current = true;
      audio.pause();
      setPlaying(false);
    } else {
      userMutedRef.current = false;
      if (audio.paused) {
        audio
          .play()
          .then(() => setPlaying(true))
          .catch(() => setPlaying(false));
      }
    }
  };

  const handleTogglePanel = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        onOpen?.();
      }
      return next;
    });
  };

  const effectivePercent = playing ? Math.round(volume * 100) : 0;
  const isMutedOrStopped = !playing || volume === 0;

  const renderVolumeIcon = (activeOnSolidBg: boolean) => {
    const iconColor = activeOnSolidBg
      ? 'text-white'
      : isMutedOrStopped
        ? 'text-[#527C63]'
        : 'text-[#42B883]';

    if (isMutedOrStopped) {
      return <VolumeX className={`h-4 w-4 ${iconColor}`} aria-hidden="true" />;
    }
    if (volume <= 0.5) {
      return <Volume1 className={`h-4 w-4 ${iconColor}`} aria-hidden="true" />;
    }
    return <Volume2 className={`h-4 w-4 ${iconColor}`} aria-hidden="true" />;
  };

  return (
    <div ref={containerRef} className="relative flex items-center">
      <button
        type="button"
        onClick={handleTogglePanel}
        title={
          isMutedOrStopped
            ? 'Atur volume musik latar (Bisu)'
            : `Atur volume musik latar (${effectivePercent}%)`
        }
        aria-label="Atur volume musik latar peta"
        aria-expanded={open}
        aria-haspopup="dialog"
        className={
          embedded
            ? `inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#42B883] sm:h-8 sm:w-8 ${
                open
                  ? 'bg-[#42B883] text-white'
                  : 'text-[#285943] hover:bg-[#DDF2D7]'
              }`
            : `island-pill pointer-events-auto inline-flex h-9 w-9 items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-[#42B883] ${
                open
                  ? 'border-[#42B883] bg-[#42B883] text-white'
                  : 'text-[#285943] hover:border-[#42B883]'
              }`
        }
      >
        {renderVolumeIcon(open)}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Pengaturan volume musik peta"
          className="island-card pointer-events-auto fixed right-2.5 top-14 z-50 w-64 max-w-[calc(100vw-1.25rem)] p-3 sm:absolute sm:right-0 sm:top-full sm:mt-3"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#285943]">
              Musik Latar Peta
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                isMutedOrStopped
                  ? 'bg-[#F1F5F2] text-[#527C63]'
                  : 'bg-[#DDF2D7] text-[#1D7A4C]'
              }`}
            >
              {isMutedOrStopped ? 'Bisu' : `${effectivePercent}%`}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleMute}
              title={isMutedOrStopped ? 'Putar musik latar' : 'Bisukan musik latar'}
              aria-label={
                isMutedOrStopped ? 'Putar musik latar' : 'Bisukan musik latar'
              }
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-[#42B883] ${
                isMutedOrStopped
                  ? 'border-[#CFE6C2] bg-[#F7FBEA] hover:bg-[#DDF2D7]'
                  : 'border-[#8ED081] bg-[#E8F8E2] hover:bg-[#DDF2D7]'
              }`}
            >
              {renderVolumeIcon(false)}
            </button>

            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={effectivePercent}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              aria-label="Volume musik latar peta"
              aria-valuetext={`${effectivePercent} persen`}
              className="np-volume-slider h-2 w-full cursor-pointer appearance-none rounded-full focus:outline-none focus:ring-2 focus:ring-[#42B883]/50"
              style={{
                background: `linear-gradient(to right, #42B883 0%, #42B883 ${effectivePercent}%, #DDF2D7 ${effectivePercent}%, #DDF2D7 100%)`,
              }}
            />

            <span className="w-8 shrink-0 text-right text-xs font-extrabold tabular-nums text-[#285943]">
              {effectivePercent}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
