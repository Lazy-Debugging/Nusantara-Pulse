'use client';

import { create } from 'zustand';
import type { Komoditas } from '@/lib/types';

interface AppState {
  peranDemoAnalis: boolean;
  setPeranDemoAnalis: (aktif: boolean) => void;
  komoditasAktif: Komoditas;
  setKomoditasAktif: (komoditas: Komoditas) => void;
  provinsiTerpilihId: string | null;
  setProvinsiTerpilihId: (id: string | null) => void;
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
  catatJelajahProvinsi: (provinsiId) => set({ provinsiTerpilihId: provinsiId }),
  panduanPetaSudahDilihat: false,
  setPanduanPetaSudahDilihat: (panduanPetaSudahDilihat) => set({ panduanPetaSudahDilihat }),
}));
