'use client';

import { useEffect, useState } from 'react';

interface CloudPlacement {
  id: string;
  variant: 1 | 2 | 3;
  left: string;
  top: string;
  widthClass: string;
}

// Bentuk awan asli dari awan-1/2/3.svg (tanpa nested clip-path & tanpa <img> decode),
// tetap mempertahankan rasio aspek aslinya sehingga bentuk awan selalu bulat fluffy.
function FluffyCloudSvg({ variant, uid }: { variant: 1 | 2 | 3; uid: string }) {
  const gradId = `cg-${uid}`;
  if (variant === 1) {
    return (
      <svg viewBox="19 14 567 337" className="h-auto w-full select-none" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="45%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#eaf6fd" />
          </linearGradient>
        </defs>
        <g fill="#bfe0f3">
          <circle cx="110" cy="225" r="85" />
          <circle cx="205" cy="165" r="105" />
          <circle cx="325" cy="140" r="120" />
          <circle cx="440" cy="185" r="95" />
          <circle cx="510" cy="235" r="70" />
          <circle cx="240" cy="245" r="95" />
          <circle cx="370" cy="245" r="100" />
        </g>
        <g transform="translate(0 -16)" fill={`url(#${gradId})`}>
          <circle cx="110" cy="225" r="81" />
          <circle cx="205" cy="165" r="101" />
          <circle cx="325" cy="140" r="116" />
          <circle cx="440" cy="185" r="91" />
          <circle cx="510" cy="235" r="66" />
          <circle cx="240" cy="245" r="91" />
          <circle cx="370" cy="245" r="96" />
        </g>
      </svg>
    );
  }
  if (variant === 2) {
    return (
      <svg viewBox="39 29 527 322" className="h-auto w-full select-none" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="45%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#eaf6fd" />
          </linearGradient>
        </defs>
        <g fill="#bfe0f3">
          <circle cx="135" cy="215" r="90" />
          <circle cx="250" cy="150" r="115" />
          <circle cx="380" cy="175" r="105" />
          <circle cx="480" cy="230" r="80" />
          <circle cx="220" cy="250" r="85" />
          <circle cx="335" cy="245" r="100" />
        </g>
        <g transform="translate(0 -16)" fill={`url(#${gradId})`}>
          <circle cx="135" cy="215" r="86" />
          <circle cx="250" cy="150" r="111" />
          <circle cx="380" cy="175" r="101" />
          <circle cx="480" cy="230" r="76" />
          <circle cx="220" cy="250" r="81" />
          <circle cx="335" cy="245" r="96" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="64 54 482 292" className="h-auto w-full select-none" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="45%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#eaf6fd" />
        </linearGradient>
      </defs>
      <g fill="#bfe0f3">
        <circle cx="150" cy="220" r="80" />
        <circle cx="250" cy="175" r="105" />
        <circle cx="370" cy="150" r="90" />
        <circle cx="455" cy="220" r="85" />
        <circle cx="300" cy="245" r="95" />
      </g>
      <g transform="translate(0 -16)" fill={`url(#${gradId})`}>
        <circle cx="150" cy="220" r="76" />
        <circle cx="250" cy="175" r="101" />
        <circle cx="370" cy="150" r="86" />
        <circle cx="455" cy="220" r="81" />
        <circle cx="300" cy="245" r="91" />
      </g>
    </svg>
  );
}

// 9 awan asli dikelompokkan ke HANYA 2 GPU compositor layer (kiri & kanan)
// agar seluruh layar penuh tertutup awan fluffy, namun animasi menyibak mulus 60fps tanpa scale().
const LEFT_CLOUDS: CloudPlacement[] = [
  { id: 'tl', variant: 1, left: '-16%', top: '-16%', widthClass: 'w-[76vw] min-w-[340px] sm:w-[58vw]' },
  { id: 'tc', variant: 2, left: '18%', top: '-18%', widthClass: 'w-[72vw] min-w-[320px] sm:w-[54vw]' },
  { id: 'ml', variant: 3, left: '-20%', top: '20%', widthClass: 'w-[74vw] min-w-[340px] sm:w-[56vw]' },
  { id: 'bl', variant: 2, left: '-16%', top: '56%', widthClass: 'w-[76vw] min-w-[340px] sm:w-[58vw]' },
  { id: 'bc', variant: 1, left: '14%', top: '58%', widthClass: 'w-[72vw] min-w-[320px] sm:w-[54vw]' },
];

const RIGHT_CLOUDS: CloudPlacement[] = [
  { id: 'tr', variant: 3, left: '52%', top: '-14%', widthClass: 'w-[74vw] min-w-[320px] sm:w-[56vw]' },
  { id: 'mc', variant: 1, left: '16%', top: '18%', widthClass: 'w-[78vw] min-w-[350px] sm:w-[60vw]' },
  { id: 'mr', variant: 2, left: '54%', top: '22%', widthClass: 'w-[74vw] min-w-[340px] sm:w-[56vw]' },
  { id: 'br', variant: 3, left: '52%', top: '56%', widthClass: 'w-[74vw] min-w-[340px] sm:w-[56vw]' },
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

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setPhase('parting');
      });
    });

    const timer = window.setTimeout(
      () => {
        setPhase('gone');
      },
      reduced ? 160 : 620,
    );

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      window.clearTimeout(timer);
    };
  }, [visible]);

  if (phase === 'gone') return null;

  const isParting = phase === 'parting';

  return (
    <div
      onClick={onSkip}
      aria-hidden="true"
      className={`fixed inset-0 z-40 overflow-hidden ${
        isParting ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
      style={{ contain: 'layout paint style' }}
    >
      {/* Lapisan latar langit tipis */}
      <div
        className="absolute inset-0 bg-[#EAF6FD]"
        style={{
          opacity: isParting ? 0 : 1,
          transition: 'opacity 420ms ease-out',
          willChange: 'opacity',
        }}
      />

      {/* Grup Awan Kiri: 1 GPU layer terkomposisi (murni translate3d + opacity, tanpa scale()) */}
      <div
        className="absolute inset-0"
        style={{
          transform: isParting ? 'translate3d(-38vw, -4vh, 0)' : 'translate3d(0, 0, 0)',
          opacity: isParting ? 0 : 1,
          transition:
            'transform 560ms cubic-bezier(0.22, 1, 0.36, 1), opacity 480ms ease-out',
          willChange: 'transform, opacity',
          backfaceVisibility: 'hidden',
        }}
      >
        {LEFT_CLOUDS.map((cloud) => (
          <div
            key={cloud.id}
            style={{ left: cloud.left, top: cloud.top }}
            className={`absolute ${cloud.widthClass}`}
          >
            <FluffyCloudSvg variant={cloud.variant} uid={cloud.id} />
          </div>
        ))}
      </div>

      {/* Grup Awan Kanan: 1 GPU layer terkomposisi (murni translate3d + opacity, tanpa scale()) */}
      <div
        className="absolute inset-0"
        style={{
          transform: isParting ? 'translate3d(38vw, 4vh, 0)' : 'translate3d(0, 0, 0)',
          opacity: isParting ? 0 : 1,
          transition:
            'transform 560ms cubic-bezier(0.22, 1, 0.36, 1), opacity 480ms ease-out',
          willChange: 'transform, opacity',
          backfaceVisibility: 'hidden',
        }}
      >
        {RIGHT_CLOUDS.map((cloud) => (
          <div
            key={cloud.id}
            style={{ left: cloud.left, top: cloud.top }}
            className={`absolute ${cloud.widthClass}`}
          >
            <FluffyCloudSvg variant={cloud.variant} uid={cloud.id} />
          </div>
        ))}
      </div>
    </div>
  );
}
