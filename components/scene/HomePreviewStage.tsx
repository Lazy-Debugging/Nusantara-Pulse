'use client';

import dynamic from 'next/dynamic';
import { useMemo, useSyncExternalStore } from 'react';
import type { Komoditas, RingkasanProvinsi } from '@/lib/types';
import { getRingkasan } from '@/lib/data';
import { FIXTURE_CATATAN_KEPUTUSAN } from '@/lib/data/fixtures';
import { useIndonesiaGeo } from '@/components/scene/geo/useIndonesiaGeo';
import type { ProvinceGeoModel } from '@/components/scene/geo/indonesiaGeo';
import type { StoryCameraWaypoint } from '@/components/scene/NusantaraMapCanvas';
import type {
  DecisionPin3D,
  SimulationVisual3D,
} from '@/components/scene/SimulationOverlay3D';
import {
  getKonsumsiDefaultTon,
  jalankanSimulasiIlustratif,
  TANGGAL_HISTORIS_CONTOH,
} from '@/components/scene/data/timeMachineHelper';

const NusantaraMapCanvas = dynamic(
  () => import('@/components/scene/NusantaraMapCanvas'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#65B9E8] text-sm font-bold text-white">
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

function subscribeCompactViewport(onStoreChange: () => void) {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia('(max-width: 767px)');
  mq.addEventListener('change', onStoreChange);
  return () => mq.removeEventListener('change', onStoreChange);
}

function getCompactViewportSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(max-width: 767px)').matches;
}

function getCompactViewportServerSnapshot(): boolean {
  return false;
}

function hitungTinggiRingkasan(ringkasan: RingkasanProvinsi | undefined): number {
  if (!ringkasan || ringkasan.risiko === 'tanpa_data' || ringkasan.selisihMedian30h === null) {
    return 0.16;
  }
  return Math.max(0.22, Math.min(1.25, 0.26 + Math.max(0, ringkasan.selisihMedian30h) * 0.048));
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

interface HomePreviewStageProps {
  activeChapter?: number;
  storyProgressRef?: React.MutableRefObject<number>;
}

const DEFAULT_PROGRESS_REF = { current: 0 };

export function HomePreviewStage({
  activeChapter = 0,
  storyProgressRef = DEFAULT_PROGRESS_REF,
}: HomePreviewStageProps) {
  const webglTersedia = useSyncExternalStore(
    subscribeKosong,
    getWebglSnapshot,
    getWebglServerSnapshot,
  );
  const isCompact = useSyncExternalStore(
    subscribeCompactViewport,
    getCompactViewportSnapshot,
    getCompactViewportServerSnapshot,
  );
  const { models, loading, error } = useIndonesiaGeo();

  const data38 = useMemo(
    () => (models ? gabungRingkasan38(models, 'cabai_merah') : []),
    [models],
  );

  // 4 titik kamera 3D mengikuti babak cerita; di HP geser target ke atas agar pulau tampil pas di ruang terbuka bawah kartu
  const storyWaypoints = useMemo<StoryCameraWaypoint[]>(() => {
    const kalbar = models?.find((m) => m.provinsiId === '61');
    const jatim = models?.find((m) => m.provinsiId === '35');
    const sulsel = models?.find((m) => m.provinsiId === '73');

    const kx = kalbar?.centroid[0] ?? -2.2;
    const kz = kalbar?.centroid[1] ?? -0.5;
    const jx = jatim?.centroid[0] ?? -1.5;
    const jz = jatim?.centroid[1] ?? 2.0;
    const sx = sulsel?.centroid[0] ?? 0.6;
    const sz = sulsel?.centroid[1] ?? 0.9;

    const midX = (kx + jx) / 2;
    const midZ = (kz + jz) / 2;

    if (isCompact) {
      return [
        // Mobile Babak 0: Zoom nyaman di barat-tengah Nusantara (tidak mengecil jadi garis tipis)
        {
          position: [-2.6, 8.8, 11.4],
          target: [-2.6, 0.1, -0.6],
        },
        // Mobile Babak 1: Fokus dekat ke Kalimantan Barat (duduk rapi di separuh bawah layar)
        {
          position: [kx, 4.6, kz + 5.6],
          target: [kx, 0.35, kz - 1.05],
        },
        // Mobile Babak 2: Rute FDP Jawa Timur -> Kalimantan Barat + kapal kargo 3D
        {
          position: [midX + 0.2, 5.4, midZ + 7.2],
          target: [midX, 0.35, midZ - 1.15],
        },
        // Mobile Babak 3: Pan ke timur (Sulawesi & Nusantara) menampilkan pin SDG 16
        {
          position: [sx - 1.1, 6.2, sz + 7.8],
          target: [sx - 1.1, 0.25, sz - 1.15],
        },
      ];
    }

    return [
      // Desktop Babak 0: Panorama kepulauan penuh untuk intro hero tengah
      {
        position: [0, 9.6, 12.8],
        target: [0, 0.1, 0.25],
      },
      // Desktop Babak 1: Zoom ke Kalimantan Barat (sedikit kanan dari kartu kiri)
      {
        position: [kx - 1.0, 4.2, kz + 5.2],
        target: [kx - 0.85, 0.45, kz - 0.1],
      },
      // Desktop Babak 2: Bingkai rute FDP Jawa Timur -> Kalimantan Barat + kapal kargo 3D
      {
        position: [midX - 1.4, 5.0, midZ + 6.4],
        target: [midX - 0.8, 0.4, midZ],
      },
      // Desktop Babak 3: Panorama sudut miring menampilkan semua pin keputusan SDG 16
      {
        position: [-0.9, 7.4, 10.4],
        target: [-0.6, 0.2, 0.15],
      },
    ];
  }, [models, isCompact]);

  // Visualisasi simulasi ilustratif khusus Babak 2 (FDP Jawa Timur -> Kalimantan Barat)
  const simulationVisual = useMemo<SimulationVisual3D | null>(() => {
    if (activeChapter !== 2 || !models) return null;
    const targetGeo = models.find((m) => m.provinsiId === '61');
    const originGeo = models.find((m) => m.provinsiId === '35');
    const targetRing = data38.find((r) => r.provinsiId === '61');
    if (!targetGeo || !originGeo || !targetRing) return null;

    const tanggalTerakhir =
      TANGGAL_HISTORIS_CONTOH[TANGGAL_HISTORIS_CONTOH.length - 1] ?? '2026-12-08';
    const hasil = jalankanSimulasiIlustratif(
      {
        jenis: 'fdp',
        provinsiId: '61',
        komoditas: 'cabai_merah',
        tanggal: tanggalTerakhir,
        volumeTon: 24,
        asalProvinsiId: '35',
        elastisitas: { rendah: -0.3, tengah: -0.5, tinggi: -0.7 },
        tarifPerTonKm: 1800,
      },
      getKonsumsiDefaultTon('cabai_merah'),
    );

    const beforeH = hitungTinggiRingkasan(targetRing);
    const perubahan = hasil.perubahanHargaPersen?.tengah ?? -5.2;
    const selisihBaru = (targetRing.selisihMedian30h ?? 0) + perubahan;
    const afterH = Math.max(0.18, Math.min(beforeH, 0.26 + Math.max(0, selisihBaru) * 0.048));

    return {
      jenis: 'fdp',
      targetProvinsiId: targetGeo.provinsiId,
      targetNama: targetRing.nama,
      targetCentroid: targetGeo.centroid,
      beforeHeight: beforeH,
      afterHeight: afterH,
      perubahanTengahPersen: perubahan,
      originProvinsiId: originGeo.provinsiId,
      originNama: originGeo.nama,
      originCentroid: originGeo.centroid,
      jarakKm: hasil.jarakKm,
    };
  }, [activeChapter, models, data38]);

  // Pin status keputusan SDG 16 khusus Babak 3
  const decisionPins = useMemo<DecisionPin3D[]>(() => {
    if (activeChapter !== 3 || !models) return [];
    const pins: DecisionPin3D[] = [];
    for (const ring of data38) {
      if (ring.risiko !== 'siaga') continue;
      const geo = models.find((m) => m.provinsiId === ring.provinsiId);
      if (!geo) continue;

      const catatan = FIXTURE_CATATAN_KEPUTUSAN.find(
        (c) =>
          c.skenario.provinsiId === ring.provinsiId && c.skenario.komoditas === 'cabai_merah',
      );
      pins.push({
        provinsiId: ring.provinsiId,
        nama: ring.nama,
        centroid: geo.centroid,
        topY: 0.05 + hitungTinggiRingkasan(ring),
        statusTindakLanjut: catatan ? catatan.status : 'belum_ditindaklanjuti',
        umurHari: 2,
      });
    }
    return pins;
  }, [activeChapter, models, data38]);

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
      <div className="flex h-full w-full items-center justify-center bg-[#65B9E8] text-sm font-bold text-white">
        Memuat GeoJSON 38 provinsi Indonesia...
      </div>
    );
  }

  return (
    <div className="h-full w-full" aria-label="Panggung peta 3D 38 provinsi Indonesia">
      <NusantaraMapCanvas
        geoModels={models}
        data={data38}
        selectedId={activeChapter === 1 || activeChapter === 2 ? '61' : null}
        onSelect={() => {}}
        resetSignal={0}
        previewOnly
        storyWaypoints={storyWaypoints}
        storyProgressRef={storyProgressRef}
        simulationVisual={simulationVisual}
        decisionPins={decisionPins}
      />
    </div>
  );
}
