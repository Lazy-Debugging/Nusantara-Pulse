'use client';

import { create } from 'zustand';
import type { Komoditas } from '@/lib/types';

export interface LevelExplorer {
  level: number;
  gelar: string;
  minXp: number;
}

export const DAFTAR_LEVEL: LevelExplorer[] = [
  { level: 1, gelar: 'Rookie Explorer', minXp: 0 },
  { level: 2, gelar: 'Regional Explorer', minXp: 100 },
  { level: 3, gelar: 'Price Detective', minXp: 250 },
  { level: 4, gelar: 'Supply Strategist', minXp: 450 },
  { level: 5, gelar: 'Policy Architect', minXp: 700 },
  { level: 6, gelar: 'National Food Guardian', minXp: 1000 },
];

export function hitungInfoLevel(xp: number) {
  let aktif = DAFTAR_LEVEL[0]!;
  let berikut: LevelExplorer | null = DAFTAR_LEVEL[1] ?? null;

  for (let i = 0; i < DAFTAR_LEVEL.length; i++) {
    const item = DAFTAR_LEVEL[i];
    if (item && xp >= item.minXp) {
      aktif = item;
      berikut = DAFTAR_LEVEL[i + 1] ?? null;
    }
  }

  const dasar = aktif.minXp;
  const target = berikut ? berikut.minXp : aktif.minXp + 200;
  const progresPersen = berikut
    ? Math.min(100, Math.round(((xp - dasar) / (target - dasar)) * 100))
    : 100;

  return {
    level: aktif.level,
    gelar: aktif.gelar,
    xpSaatIni: xp,
    xpTargetBerikut: target,
    progresPersen,
  };
}

interface AppState {
  peranDemoAnalis: boolean;
  setPeranDemoAnalis: (aktif: boolean) => void;
  komoditasAktif: Komoditas;
  setKomoditasAktif: (komoditas: Komoditas) => void;
  provinsiTerpilihId: string | null;
  setProvinsiTerpilihId: (id: string | null) => void;
  xpExplorer: number;
  provinsiDijelajahi: string[];
  catatJelajahProvinsi: (provinsiId: string) => void;
  panduanPetaSudahDilihat: boolean;
  setPanduanPetaSudahDilihat: (sudah: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  peranDemoAnalis: false,
  setPeranDemoAnalis: (aktif) => set({ peranDemoAnalis: aktif }),
  komoditasAktif: 'cabai_merah',
  setKomoditasAktif: (komoditasAktif) => set({ komoditasAktif }),
  provinsiTerpilihId: null,
  setProvinsiTerpilihId: (provinsiTerpilihId) => set({ provinsiTerpilihId }),
  xpExplorer: 40,
  provinsiDijelajahi: ['61'],
  catatJelajahProvinsi: (provinsiId) =>
    set((state) => {
      if (state.provinsiDijelajahi.includes(provinsiId)) {
        return { provinsiTerpilihId: provinsiId };
      }
      return {
        provinsiTerpilihId: provinsiId,
        provinsiDijelajahi: [...state.provinsiDijelajahi, provinsiId],
        xpExplorer: state.xpExplorer + 20,
      };
    }),
  panduanPetaSudahDilihat: false,
  setPanduanPetaSudahDilihat: (panduanPetaSudahDilihat) => set({ panduanPetaSudahDilihat }),
}));
