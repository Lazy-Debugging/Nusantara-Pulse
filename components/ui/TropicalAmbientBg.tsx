'use client';

import { motion, useReducedMotion } from 'framer-motion';

interface TropicalAmbientBgProps {
  variant?: 'rapor' | 'metodologi';
}

/**
 * Latar belakang animasi React ringan (Framer Motion, murni GPU transform)
 * bergaya Tropical Explorer untuk halaman non-3D (/keputusan & /metodologi).
 * - Tanpa CSS blur/filter berat sehingga lancar di laptop & HP biasa.
 * - Otomatis diam saat prefers-reduced-motion aktif.
 */
export function TropicalAmbientBg({ variant = 'rapor' }: TropicalAmbientBgProps) {
  const prefersReducedMotion = useReducedMotion();
  const isMetodologi = variant === 'metodologi';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#F7FBEA]"
      style={{ contain: 'layout paint style' }}
    >
      {/* Pola titik koordinat peta tropis super halus */}
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(66, 184, 131, 0.22) 1.25px, transparent 1.25px)',
          backgroundSize: '30px 30px',
        }}
      />

      {/* Awan tropis 1 melayang pelan di kiri atas */}
      <motion.svg
        viewBox="0 0 260 110"
        className="absolute -left-10 top-14 w-56 opacity-80 sm:w-72"
        animate={
          prefersReducedMotion
            ? undefined
            : { x: [0, 36, 0], y: [0, -8, 0] }
        }
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      >
        <g fill={isMetodologi ? '#E1F3FF' : '#DDF2D7'}>
          <circle cx="66" cy="68" r="34" />
          <circle cx="118" cy="48" r="42" />
          <circle cx="174" cy="56" r="36" />
          <circle cx="212" cy="74" r="24" />
          <rect x="66" y="64" width="146" height="36" rx="18" />
        </g>
      </motion.svg>

      {/* Awan tropis 2 melayang pelan di kanan atas */}
      <motion.svg
        viewBox="0 0 260 110"
        className="absolute -right-12 top-24 w-60 opacity-75 sm:w-80"
        animate={
          prefersReducedMotion
            ? undefined
            : { x: [0, -40, 0], y: [0, 10, 0] }
        }
        transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
      >
        <g fill={isMetodologi ? '#DDF2D7' : '#E1F3FF'}>
          <circle cx="58" cy="70" r="28" />
          <circle cx="106" cy="46" r="40" />
          <circle cx="164" cy="54" r="38" />
          <circle cx="208" cy="72" r="26" />
          <rect x="58" y="62" width="150" height="36" rx="18" />
        </g>
      </motion.svg>

      {/* Cincin kompas / radar kepulauan berputar sangat pelan di kanan bawah */}
      <motion.svg
        viewBox="0 0 320 320"
        className="absolute -bottom-24 -right-24 h-72 w-72 opacity-55 sm:h-96 sm:w-96"
        animate={prefersReducedMotion ? undefined : { rotate: 360 }}
        transition={{ duration: 90, repeat: Infinity, ease: 'linear' }}
      >
        <circle
          cx="160"
          cy="160"
          r="142"
          fill="none"
          stroke={isMetodologi ? '#65B9E8' : '#8ED081'}
          strokeWidth="2"
          strokeDasharray="8 12"
        />
        <circle
          cx="160"
          cy="160"
          r="102"
          fill="none"
          stroke={isMetodologi ? '#C9BEFF' : '#FFCF56'}
          strokeWidth="2"
          strokeDasharray="5 10"
        />
        <circle
          cx="160"
          cy="160"
          r="58"
          fill={isMetodologi ? '#E1F3FF' : '#FFF2C7'}
          opacity="0.55"
        />
      </motion.svg>

      {/* Siluet daun & pulau mengapung lembut di sisi kiri bawah */}
      <motion.svg
        viewBox="0 0 240 160"
        className="absolute -left-8 bottom-12 w-48 opacity-65 sm:w-64"
        animate={
          prefersReducedMotion
            ? undefined
            : { y: [0, -14, 0], rotate: [-1.5, 1.5, -1.5] }
        }
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      >
        <ellipse cx="110" cy="120" rx="88" ry="24" fill="#DDF2D7" />
        <ellipse cx="95" cy="108" rx="58" ry="18" fill="#BCE4B0" opacity="0.7" />
        <circle cx="155" cy="64" r="22" fill={isMetodologi ? '#E1F3FF' : '#FFF2C7'} />
        <circle cx="72" cy="76" r="14" fill="#E1F3FF" />
      </motion.svg>

      {/* Gelombang laut tropis halus di tepi bawah */}
      <motion.svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 h-16 w-[112%] opacity-60 sm:h-24"
        animate={prefersReducedMotion ? undefined : { x: ['0%', '-4%', '0%'] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path
          d="M0,64 C240,108 480,22 720,64 C960,106 1200,26 1440,64 L1440,120 L0,120 Z"
          fill={isMetodologi ? '#E1F3FF' : '#DDF2D7'}
        />
      </motion.svg>
    </div>
  );
}
