'use client';

import dynamic from 'next/dynamic';
import { useMemo, useSyncExternalStore } from 'react';
import type { Komoditas, RingkasanProvinsi } from '@/lib/types';
import { getRingkasan } from '@/lib/data';
import { useIndonesiaGeo } from '@/components/scene/geo/useIndonesiaGeo';
import type { ProvinceGeoModel } from '@/components/scene/geo/indonesiaGeo';

const NusantaraMapCanvas = dynamic(
  () => import('@/components/scene/NusantaraMapCanvas'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#E1F3FF] text-sm font-bold text-[#285943]">
        Memuat kepulauan tropis 38 provinsi...
      </div>
    ),
  },
);

let cachedWebglSupport: boolean | null = null;

function subscribeKosong() {
  return () => {};
}

function getWebglSnapshot(): boolean {
  if (cachedWebglSupport !== null) return cachedWebglSupport;
  try {
    const canvas = document.createElement('canvas');
    cachedWebglSupport = Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    cachedWebglSupport = false;
  }
  return cachedWebglSupport;
}

function getWebglServerSnapshot(): boolean {
  return true;
}

function gabungRingkasan38(
  geoModels: ProvinceGeoModel[],
  komoditas: Komoditas,
): RingkasanProvinsi[] {
  const dasar = getRingkasan(komoditas);
  const byId = new Map(dasar.map((item) => [item.provinsiId, item]));
  return geoModels.map((geo) => {
    const ada = byId.get(geo.provinsiId);
    if (ada) return ada;
    return {
      provinsiId: geo.provinsiId,
      nama: geo.nama,
      komoditas,
      harga: null,
      tanggal: null,
      perubahan7h: null,
      selisihMedian30h: null,
      risiko: 'tanpa_data',
      alasan: ['Data tidak tersedia pada cakupan contoh saat ini'],
    };
  });
}

export function HomePreviewStage() {
  const webglTersedia = useSyncExternalStore(
    subscribeKosong,
    getWebglSnapshot,
    getWebglServerSnapshot,
  );
  const { models, loading, error } = useIndonesiaGeo();

  const data38 = useMemo(
    () => (models ? gabungRingkasan38(models, 'cabai_merah') : []),
    [models],
  );

  if (!webglTersedia) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#E1F3FF] p-6 text-center text-sm font-semibold text-[#285943]">
        Pratinjau 3D membutuhkan WebGL. Buka Jelajah Peta untuk menggunakan Tabel 2D aksesibel.
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#FFE5DC] p-6 text-center text-sm font-bold text-[#9F3518]">
        {error}
      </div>
    );
  }

  if (loading || !models) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#E1F3FF] text-sm font-bold text-[#285943]">
        Memuat GeoJSON 38 provinsi Indonesia...
      </div>
    );
  }

  return (
    <div className="h-full w-full" aria-label="Pratinjau peta 3D 38 provinsi Indonesia">
      <NusantaraMapCanvas
        geoModels={models}
        data={data38}
        selectedId={null}
        onSelect={() => {}}
        resetSignal={0}
        previewOnly
      />
    </div>
  );
}
