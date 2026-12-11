'use client';

import { useRef, useState } from 'react';

interface MobileThumbstickProps {
  onMove: (x: number, z: number) => void;
}

const OUTER_RADIUS = 40; // px (total 92px agar pas di layar HP 360-390px)
const MAX_KNOB_OFFSET = 28; // px jarak maksimal geser tombol tengah
const DEADZONE = 0.12;

export function MobileThumbstick({ onMove }: MobileThumbstickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState<boolean>(false);

  const updateFromClientPoint = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);

    const clampedDist = Math.min(dist, MAX_KNOB_OFFSET);
    const ratio = dist > 0 ? clampedDist / dist : 0;
    const kx = dx * ratio;
    const ky = dy * ratio;

    setKnob({ x: kx, y: ky });

    const normMag = clampedDist / MAX_KNOB_OFFSET;
    if (normMag < DEADZONE) {
      onMove(0, 0);
      return;
    }

    // Skala ulang sesudah deadzone agar transisi gerak halus dari 0..1
    const adjustedMag = (normMag - DEADZONE) / (1 - DEADZONE);
    const dirX = dist > 0 ? dx / dist : 0;
    const dirY = dist > 0 ? dy / dist : 0;
    onMove(dirX * adjustedMag, dirY * adjustedMag);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setActive(true);
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handleRelease = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Joystick gerak karakter"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handleRelease}
      onPointerCancel={handleRelease}
      style={{ width: OUTER_RADIUS * 2 + 12, height: OUTER_RADIUS * 2 + 12 }}
      className={`pointer-events-auto fixed bottom-[calc(4.4rem+env(safe-area-inset-bottom))] left-3 z-20 flex touch-none select-none items-center justify-center rounded-full border-2 transition-colors md:bottom-5 md:left-4 md:hidden [@media(pointer:coarse)]:flex ${
        active
          ? 'border-[#42B883] bg-white/45 shadow-lg'
          : 'border-white/75 bg-[#285943]/25 shadow-md'
      }`}
    >
      {/* Cincin arah dalam */}
      <div
        className="pointer-events-none absolute inset-2 rounded-full border border-white/50"
        aria-hidden="true"
      />

      {/* Knob analog bergaya Roblox */}
      <div
        aria-hidden="true"
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          transition: active ? 'none' : 'transform 140ms ease-out',
        }}
        className={`pointer-events-none h-10 w-10 rounded-full border-2 shadow-md ${
          active
            ? 'border-[#285943] bg-[#42B883]'
            : 'border-[#285943]/70 bg-white/90'
        }`}
      />
    </div>
  );
}
