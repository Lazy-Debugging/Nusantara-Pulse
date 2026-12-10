'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';

interface CloudLayer {
  id: string;
  src: string;
  w: number;
  h: number;
  left: string;
  top: string;
  exitTransform: string;
}

// 9 awan besar berlapis (tanpa filter CSS drop-shadow) untuk menutup 100% layar
// dan menyibak mulus 60fps lewat komposisi GPU (transform + opacity).
const CLOUD_LAYERS: CloudLayer[] = [
  {
    id: 'tl',
    src: '/images/awan-1.svg',
    w: 567,
    h: 337,
    left: '-18%',
    top: '-18%',
    exitTransform: 'translate3d(-38vw, -26vh, 0) scale(1.18)',
  },
  {
    id: 'tc',
    src: '/images/awan-2.svg',
    w: 527,
    h: 322,
    left: '22%',
    top: '-20%',
    exitTransform: 'translate3d(0, -32vh, 0) scale(1.18)',
  },
  {
    id: 'tr',
    src: '/images/awan-3.svg',
    w: 482,
    h: 292,
    left: '58%',
    top: '-16%',
    exitTransform: 'translate3d(38vw, -26vh, 0) scale(1.18)',
  },
  {
    id: 'ml',
    src: '/images/awan-3.svg',
    w: 482,
    h: 292,
    left: '-22%',
    top: '22%',
    exitTransform: 'translate3d(-44vw, 0, 0) scale(1.2)',
  },
  {
    id: 'mc',
    src: '/images/awan-1.svg',
    w: 567,
    h: 337,
    left: '16%',
    top: '20%',
    exitTransform: 'translate3d(0, -10vh, 0) scale(1.28)',
  },
  {
    id: 'mr',
    src: '/images/awan-2.svg',
    w: 527,
    h: 322,
    left: '56%',
    top: '22%',
    exitTransform: 'translate3d(44vw, 0, 0) scale(1.2)',
  },
  {
    id: 'bl',
    src: '/images/awan-2.svg',
    w: 527,
    h: 322,
    left: '-18%',
    top: '58%',
    exitTransform: 'translate3d(-36vw, 28vh, 0) scale(1.18)',
  },
  {
    id: 'bc',
    src: '/images/awan-1.svg',
    w: 567,
    h: 337,
    left: '20%',
    top: '60%',
    exitTransform: 'translate3d(0, 32vh, 0) scale(1.18)',
  },
  {
    id: 'br',
    src: '/images/awan-3.svg',
    w: 482,
    h: 292,
    left: '58%',
    top: '58%',
    exitTransform: 'translate3d(36vw, 28vh, 0) scale(1.18)',
  },
];

interface CloudTransitionProps {
  visible: boolean;
  onSkip: () => void;
}

export function CloudTransition({ visible, onSkip }: CloudTransitionProps) {
  const [phase, setPhase] = useState<'cover' | 'parting' | 'gone'>(
    visible ? 'cover' : 'gone',
  );

  useEffect(() => {
    if (visible) {
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const raf = window.requestAnimationFrame(() => {
      setPhase('parting');
    });
    const timer = window.setTimeout(
      () => {
        setPhase('gone');
      },
      reduced ? 160 : 720,
    );
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [visible]);

  if (phase === 'gone') return null;

  const isParting = phase === 'parting';

  return (
    <div
      onClick={onSkip}
      aria-hidden="true"
      className={`fixed inset-0 z-40 overflow-hidden transition-opacity duration-500 ease-out ${
        isParting ? 'pointer-events-none opacity-0' : 'pointer-events-auto opacity-100'
      }`}
      style={{ backgroundColor: '#EAF6FD', willChange: 'opacity' }}
    >
      {CLOUD_LAYERS.map((cloud) => (
        <div
          key={cloud.id}
          style={{
            left: cloud.left,
            top: cloud.top,
            transform: isParting ? cloud.exitTransform : 'translate3d(0, 0, 0) scale(1.12)',
            opacity: isParting ? 0 : 1,
            transition:
              'transform 680ms cubic-bezier(0.22, 1, 0.36, 1), opacity 580ms ease-out',
            willChange: 'transform, opacity',
          }}
          className="absolute w-[74vw] min-w-[360px] sm:w-[60vw]"
        >
          <Image
            src={cloud.src}
            alt=""
            width={cloud.w}
            height={cloud.h}
            unoptimized
            priority
            className="h-auto w-full select-none"
          />
        </div>
      ))}
    </div>
  );
}
