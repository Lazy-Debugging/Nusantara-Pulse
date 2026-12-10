'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Component,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bot,
  ClipboardCheck,
  Clock,
  Compass,
  Footprints,
  Globe2,
  Info,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  Table2,
  TrendingUp,
  X,
} from 'lucide-react';
import type { Komoditas, RingkasanProvinsi, Risiko, Skenario } from '@/lib/types';
import { FIXTURE_CATATAN_KEPUTUSAN } from '@/lib/data/fixtures';
import {
  formatPersen,
  formatRupiah,
  formatTanggalIndonesia,
  LABEL_KOMODITAS,
  LABEL_RISIKO,
} from '@/lib/format';
import { useAppStore } from '@/lib/store';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ProvinceTable2D } from '@/components/ui/ProvinceTable2D';
import { ProvinceForecastChart } from '@/components/ui/ProvinceForecastChart';
import { CloudTransition } from '@/components/ui/CloudTransition';
import { MapAudioButton } from '@/components/ui/MapAudioButton';
import { CommodityDropdown } from '@/components/ui/CommodityDropdown';
import { TimeMachineBar } from '@/components/ui/TimeMachineBar';
import {
  SimulatorPanel,
  type SavedScenarioItem,
} from '@/components/ui/SimulatorPanel';
import { useIndonesiaGeo } from '@/components/scene/geo/useIndonesiaGeo';
import type { ProvinceGeoModel } from '@/components/scene/geo/indonesiaGeo';
import {
  hitungTinggiProvinsi,
  type CameraMode,
} from '@/components/scene/NusantaraMapCanvas';
import type {
  DecisionPin3D,
  SimulationVisual3D,
} from '@/components/scene/SimulationOverlay3D';
import {
  getKonsumsiDefaultTon,
  getPrakiraanMesinWaktu,
  getRingkasanPadaTanggal,
  jalankanSimulasiIlustratif,
  TANGGAL_HISTORIS_CONTOH,
} from '@/components/scene/data/timeMachineHelper';

const NusantaraMapCanvas = dynamic(
  () => import('@/components/scene/NusantaraMapCanvas'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center bg-[#EAF6FD]" />
    ),
  },
);

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  ErrorBoundaryState
> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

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

const LEGENDA_RISIKO: { risiko: Risiko; warna: string }[] = [
  { risiko: 'siaga', warna: '#FF8A65' },
  { risiko: 'waspada', warna: '#FFCF56' },
  { risiko: 'normal', warna: '#8ED081' },
  { risiko: 'tanpa_data', warna: '#CBD5E1' },
];

function gabungRingkasan38(
  geoModels: ProvinceGeoModel[] | null,
  komoditas: Komoditas,
  tanggal: string,
): RingkasanProvinsi[] {
  const dasar = getRingkasanPadaTanggal(komoditas, tanggal);
  if (!geoModels) return dasar;

  const byId = new Map(dasar.map((item) => [item.provinsiId, item]));
  const gabung = geoModels.map((geo): RingkasanProvinsi => {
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

  const urutanRisiko: Record<Risiko, number> = {
    siaga: 0,
    waspada: 1,
    normal: 2,
    tanpa_data: 3,
  };
  return gabung.sort(
    (a, b) =>
      urutanRisiko[a.risiko] - urutanRisiko[b.risiko] || a.nama.localeCompare(b.nama, 'id'),
  );
}

interface AiSummaryState {
  key: string;
  loading: boolean;
  tersedia?: boolean;
  penyedia?: string | null;
  ringkasan?: string;
}

export function MapStage() {
  const komoditas = useAppStore((s) => s.komoditasAktif);
  const setKomoditas = useAppStore((s) => s.setKomoditasAktif);
  const selectedId = useAppStore((s) => s.provinsiTerpilihId);
  const catatJelajahProvinsi = useAppStore((s) => s.catatJelajahProvinsi);

  const [modeTampilan, setModeTampilan] = useState<'3d' | '2d'>('3d');
  const [cameraMode, setCameraMode] = useState<CameraMode>('third_person');
  const [panelTab, setPanelTab] = useState<'detail' | 'simulator'>('detail');
  const [horizon, setHorizon] = useState<7 | 14>(7);
  const [tanggalIdx, setTanggalIdx] = useState<number>(TANGGAL_HISTORIS_CONTOH.length - 1);
  const [tampilkanAktual, setTampilkanAktual] = useState<boolean>(false);

  // Progressive disclosure: panel inspektor, Mesin Waktu, & legenda TERTUTUP saat baru masuk
  const [panelTerbuka, setPanelTerbuka] = useState<boolean>(false);
  const [timeMachineOpen, setTimeMachineOpen] = useState<boolean>(false);
  const [legendOpen, setLegendOpen] = useState<boolean>(false);

  const [nearProvinceId, setNearProvinceId] = useState<string | null>(null);
  const [walkTarget, setWalkTarget] = useState<[number, number] | null>(null);
  const [flyTarget, setFlyTarget] = useState<[number, number] | null>(null);
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [drawCalls, setDrawCalls] = useState<number | null>(null);
  const [sceneReady, setSceneReady] = useState<boolean>(false);
  const [introAktif, setIntroAktif] = useState<boolean>(true);
  const [aiState, setAiState] = useState<AiSummaryState | null>(null);
  const deepLinkAppliedRef = useRef<boolean>(false);

  const [konsumsiTon, setKonsumsiTon] = useState<number>(() => getKonsumsiDefaultTon(komoditas));
  const [savedScenarios, setSavedScenarios] = useState<SavedScenarioItem[]>([]);
  const [activeSavedId, setActiveSavedId] = useState<string | null>(null);
  const [draftSkenario, setDraftSkenario] = useState<Skenario>({
    jenis: 'fdp',
    provinsiId: '61',
    komoditas,
    tanggal: TANGGAL_HISTORIS_CONTOH[TANGGAL_HISTORIS_CONTOH.length - 1] ?? '2026-12-08',
    volumeTon: 24,
    asalProvinsiId: '35',
    elastisitas: { rendah: -0.3, tengah: -0.5, tinggi: -0.7 },
    tarifPerTonKm: 1800,
  });

  const touchMoveRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const { models: geoModels, loading: geoLoading, error: geoError } = useIndonesiaGeo();

  const webglTersedia = useSyncExternalStore(
    subscribeKosong,
    getWebglSnapshot,
    getWebglServerSnapshot,
  );

  const tanggalAktif =
    TANGGAL_HISTORIS_CONTOH[tanggalIdx] ??
    TANGGAL_HISTORIS_CONTOH[TANGGAL_HISTORIS_CONTOH.length - 1] ??
    '2026-12-08';
  const isTanggalHistoris = tanggalIdx < TANGGAL_HISTORIS_CONTOH.length - 1;

  useEffect(() => {
    if (!introAktif || geoLoading || !sceneReady) return;
    const timer = window.setTimeout(() => {
      setIntroAktif(false);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [introAktif, geoLoading, sceneReady]);

  useEffect(() => {
    if (!introAktif) return;
    const fallbackTimer = window.setTimeout(() => {
      setIntroAktif(false);
    }, 3200);
    return () => window.clearTimeout(fallbackTimer);
  }, [introAktif]);

  // Dukungan tombol "Lihat di peta" (/peta?provinsi=61) dari Rapor Keputusan
  useEffect(() => {
    if (deepLinkAppliedRef.current || !geoModels || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const provParam = params.get('provinsi');
    if (!provParam) return;
    const targetGeo = geoModels.find((g) => g.provinsiId === provParam);
    if (!targetGeo) return;
    deepLinkAppliedRef.current = true;
    const timer = window.setTimeout(() => {
      catatJelajahProvinsi(targetGeo.provinsiId);
      setCameraMode('orbit');
      setFlyTarget(targetGeo.centroid);
      setPanelTerbuka(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [geoModels, catatJelajahProvinsi]);

  const dataRingkasan = useMemo(
    () => gabungRingkasan38(geoModels, komoditas, tanggalAktif),
    [geoModels, komoditas, tanggalAktif],
  );

  const jumlahSiaga = dataRingkasan.filter((d) => d.risiko === 'siaga').length;

  const sorotanSiaga =
    dataRingkasan
      .filter((d) => d.risiko === 'siaga')
      .sort((a, b) => (b.selisihMedian30h ?? 0) - (a.selisihMedian30h ?? 0))[0] ??
    dataRingkasan.find((d) => d.risiko === 'waspada') ??
    dataRingkasan[0];

  const provinsiTerpilih =
    dataRingkasan.find((p) => p.provinsiId === selectedId) ?? sorotanSiaga ?? dataRingkasan[0];
  const provinsiTerdekat = nearProvinceId
    ? dataRingkasan.find((p) => p.provinsiId === nearProvinceId) ?? null
    : null;

  const mesinWaktuData = useMemo(() => {
    if (!provinsiTerpilih) return null;
    return getPrakiraanMesinWaktu(provinsiTerpilih.provinsiId, komoditas, tanggalAktif, horizon);
  }, [provinsiTerpilih, komoditas, tanggalAktif, horizon]);

  const effectiveDraft = useMemo<Skenario>(() => {
    const provId = provinsiTerpilih?.provinsiId ?? draftSkenario.provinsiId;
    const jenisAman =
      draftSkenario.jenis === 'sphp' && komoditas !== 'beras' ? 'gpm' : draftSkenario.jenis;
    return {
      ...draftSkenario,
      jenis: jenisAman,
      provinsiId: provId,
      komoditas,
      tanggal: tanggalAktif,
    };
  }, [draftSkenario, provinsiTerpilih, komoditas, tanggalAktif]);

  const simulationVisual = useMemo<SimulationVisual3D | null>(() => {
    if (!panelTerbuka || panelTab !== 'simulator' || !geoModels || !provinsiTerpilih) return null;

    const saved = savedScenarios.find((s) => s.id === activeSavedId);
    const skenarioAktif = saved ? saved.skenario : effectiveDraft;
    const hasilAktif = saved
      ? saved.hasil
      : jalankanSimulasiIlustratif(skenarioAktif, konsumsiTon);

    const targetGeo = geoModels.find((g) => g.provinsiId === skenarioAktif.provinsiId);
    const targetRing = dataRingkasan.find((r) => r.provinsiId === skenarioAktif.provinsiId);
    if (!targetGeo || !targetRing || !hasilAktif.perubahanHargaPersen) return null;

    const beforeH = hitungTinggiProvinsi(targetRing);
    const perubahan = hasilAktif.perubahanHargaPersen.tengah;
    const selisihBaru = (targetRing.selisihMedian30h ?? 0) + perubahan;
    const afterH = Math.max(0.18, Math.min(beforeH, 0.26 + Math.max(0, selisihBaru) * 0.048));

    const originGeo = skenarioAktif.asalProvinsiId
      ? geoModels.find((g) => g.provinsiId === skenarioAktif.asalProvinsiId)
      : undefined;

    return {
      jenis: skenarioAktif.jenis,
      targetProvinsiId: targetGeo.provinsiId,
      targetNama: targetRing.nama,
      targetCentroid: targetGeo.centroid,
      beforeHeight: beforeH,
      afterHeight: afterH,
      perubahanTengahPersen: perubahan,
      originProvinsiId: originGeo?.provinsiId,
      originNama: originGeo?.nama,
      originCentroid: originGeo?.centroid,
      jarakKm: hasilAktif.jarakKm,
    };
  }, [
    panelTerbuka,
    panelTab,
    geoModels,
    provinsiTerpilih,
    savedScenarios,
    activeSavedId,
    effectiveDraft,
    konsumsiTon,
    dataRingkasan,
  ]);

  // Penanda status keputusan pada provinsi Siaga (Tingkat 3 — terhubung ke fixture Rapor Keputusan)
  const decisionPins = useMemo<DecisionPin3D[]>(() => {
    if (!geoModels) return [];
    const pins: DecisionPin3D[] = [];
    for (const ring of dataRingkasan) {
      if (ring.risiko !== 'siaga') continue;
      const geo = geoModels.find((g) => g.provinsiId === ring.provinsiId);
      if (!geo) continue;

      const catatan = FIXTURE_CATATAN_KEPUTUSAN.find(
        (c) =>
          c.skenario.provinsiId === ring.provinsiId && c.skenario.komoditas === komoditas,
      );
      const topY = 0.05 + hitungTinggiProvinsi(ring);
      pins.push({
        provinsiId: ring.provinsiId,
        nama: ring.nama,
        centroid: geo.centroid,
        topY,
        statusTindakLanjut: catatan ? catatan.status : 'belum_ditindaklanjuti',
        umurHari: 2,
      });
    }
    return pins;
  }, [geoModels, dataRingkasan, komoditas]);

  const statusKeputusanTerpilih = useMemo(() => {
    if (!provinsiTerpilih || provinsiTerpilih.risiko !== 'siaga') return null;
    const catatan = FIXTURE_CATATAN_KEPUTUSAN.find(
      (c) =>
        c.skenario.provinsiId === provinsiTerpilih.provinsiId &&
        c.skenario.komoditas === komoditas,
    );
    return catatan
      ? { status: catatan.status, ada: true as const }
      : { status: 'Belum ditindaklanjuti · 2 hari', ada: false as const };
  }, [provinsiTerpilih, komoditas]);

  const currentAiKey = provinsiTerpilih
    ? `${provinsiTerpilih.provinsiId}:${komoditas}:${tanggalAktif}:${horizon}`
    : '';
  const activeAi = aiState && aiState.key === currentAiKey ? aiState : null;

  const handleChangeKomoditas = (next: Komoditas) => {
    setKomoditas(next);
    setKonsumsiTon(getKonsumsiDefaultTon(next));
    setSavedScenarios([]);
    setActiveSavedId(null);
  };

  const handlePilihProvinsi = useCallback(
    (id: string) => {
      catatJelajahProvinsi(id);
      setPanelTerbuka(true);
      setLegendOpen(false);
      const geo = geoModels?.find((g) => g.provinsiId === id);
      if (geo && cameraMode === 'orbit') {
        setFlyTarget(geo.centroid);
      }
    },
    [catatJelajahProvinsi, geoModels, cameraMode],
  );

  const handleWalkToProvince = useCallback(
    (provinsiId: string, centroid?: [number, number]) => {
      const targetPos =
        centroid ?? geoModels?.find((g) => g.provinsiId === provinsiId)?.centroid ?? null;
      if (targetPos) {
        setWalkTarget(targetPos);
      }
      catatJelajahProvinsi(provinsiId);
      // Jika sudah dekat pulau yang diklik, buka panel; jika jauh, biarkan karakter berlayar dulu agar layar lega
      if (nearProvinceId === provinsiId) {
        setPanelTerbuka(true);
      }
    },
    [catatJelajahProvinsi, geoModels, nearProvinceId],
  );

  const handleReachTarget = useCallback(() => {
    setWalkTarget(null);
  }, []);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handleResetKamera = () => {
    setFlyTarget(null);
    setResetSignal((n) => n + 1);
  };

  const handleMintaRingkasanAi = async () => {
    if (!provinsiTerpilih || !mesinWaktuData) return;
    const key = currentAiKey;
    setAiState({ key, loading: true });

    const prakiraan = mesinWaktuData.prakiraan;
    const pertama = prakiraan.titik[0];
    const terakhir = prakiraan.titik[prakiraan.titik.length - 1];

    try {
      const res = await fetch('/api/analisis-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          namaProvinsi: provinsiTerpilih.nama,
          komoditasLabel: LABEL_KOMODITAS[komoditas],
          komoditasKode: komoditas,
          harga: provinsiTerpilih.harga,
          tanggal: provinsiTerpilih.tanggal,
          perubahan7h: provinsiTerpilih.perubahan7h,
          selisihMedian30h: provinsiTerpilih.selisihMedian30h,
          risiko: provinsiTerpilih.risiko,
          alasan: provinsiTerpilih.alasan,
          statusData: provinsiTerpilih.risiko === 'tanpa_data' ? 'AKTUAL' : 'CONTOH',
          prakiraan: {
            horizon: prakiraan.horizon,
            metode: prakiraan.metode,
            mape: prakiraan.mape,
            mapeNaif: prakiraan.mapeNaif,
            titikAwal: pertama?.harga ?? null,
            titikAkhir: terakhir?.harga ?? null,
            rentangBawahAkhir: terakhir?.bawah ?? null,
            rentangAtasAkhir: terakhir?.atas ?? null,
          },
        }),
      });
      const json = (await res.json()) as {
        tersedia?: boolean;
        penyedia?: string | null;
        ringkasan?: string;
        error?: string;
      };
      setAiState({
        key,
        loading: false,
        tersedia: json.tersedia ?? false,
        penyedia: json.penyedia ?? null,
        ringkasan:
          json.ringkasan ?? json.error ?? 'Tidak dapat memperoleh ringkasan dari server.',
      });
    } catch {
      setAiState({
        key,
        loading: false,
        tersedia: false,
        penyedia: null,
        ringkasan: 'Gagal terhubung ke endpoint /api/analisis-ai.',
      });
    }
  };

  const setTouchMove = (x: number, z: number) => {
    touchMoveRef.current = { x, z };
  };

  if (modeTampilan === '2d' || !webglTersedia) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 pb-10 pt-20 sm:px-6">
        <div className="island-card flex flex-wrap items-center justify-between gap-3 p-4">
          <CommodityDropdown
            value={komoditas}
            onChange={handleChangeKomoditas}
            siagaCount={jumlahSiaga}
            showContohBadge
          />

          {webglTersedia && (
            <button
              type="button"
              onClick={() => setModeTampilan('3d')}
              className="island-btn inline-flex items-center gap-1.5 bg-[#42B883] px-4 py-1.5 text-xs font-extrabold text-white"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kembali ke Peta 3D</span>
            </button>
          )}
        </div>

        {!webglTersedia && (
          <div className="island-card border-[#FFCF56] bg-[#FFF2C7] p-3 text-xs font-semibold text-[#7A5600]">
            WebGL tidak terdeteksi pada perangkat ini. Menampilkan tabel 2D untuk{' '}
            {dataRingkasan.length} provinsi sebagai alternatif aksesibel.
          </div>
        )}

        <ProvinceTable2D
          data={dataRingkasan}
          selectedId={provinsiTerpilih?.provinsiId ?? null}
          onSelect={(id) => {
            handlePilihProvinsi(id);
            setModeTampilan('3d');
          }}
        />
      </div>
    );
  }

  return (
    <div className="relative h-screen min-h-[580px] w-full overflow-hidden bg-[#65B9E8]">
      {/* Transisi awan GPU-composited menuju model karakter */}
      <CloudTransition visible={introAktif} onSkip={() => setIntroAktif(false)} />

      {geoError ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#FFE5DC] p-6 text-center">
          <p className="text-sm font-bold text-[#9F3518]">{geoError}</p>
          <button
            type="button"
            onClick={() => setModeTampilan('2d')}
            className="island-btn bg-[#42B883] px-4 py-2 text-xs font-extrabold text-white"
          >
            Buka Tabel 2D
          </button>
        </div>
      ) : geoLoading || !geoModels ? (
        <div className="h-full w-full bg-[#EAF6FD]" />
      ) : (
        <CanvasErrorBoundary
          fallback={
            <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#E1F3FF] p-6 text-center">
              <p className="text-sm font-bold text-[#285943]">
                Kanvas 3D tidak dapat dimuat di peramban ini. Gunakan tabel 2D sebagai alternatif.
              </p>
              <button
                type="button"
                onClick={() => setModeTampilan('2d')}
                className="island-btn bg-[#42B883] px-4 py-2 text-xs font-extrabold text-white"
              >
                Buka Tabel 2D
              </button>
            </div>
          }
        >
          <NusantaraMapCanvas
            geoModels={geoModels}
            data={dataRingkasan}
            selectedId={panelTerbuka ? (provinsiTerpilih?.provinsiId ?? null) : null}
            nearProvinceId={nearProvinceId}
            onSelect={handlePilihProvinsi}
            onNearProvinceChange={setNearProvinceId}
            resetSignal={resetSignal}
            cameraMode={cameraMode}
            flyTarget={flyTarget}
            walkTarget={walkTarget}
            onReachTarget={handleReachTarget}
            onIslandClickWalk={handleWalkToProvince}
            touchMoveRef={touchMoveRef}
            onRenderStats={setDrawCalls}
            onSceneReady={handleSceneReady}
            simulationVisual={simulationVisual}
            decisionPins={decisionPins}
          />
        </CanvasErrorBoundary>
      )}

      {/* HUD Kiri-Atas: HANYA 1 kapsul gabungan (Komoditas + Siaga + CONTOH) */}
      <div className="pointer-events-none fixed left-3 top-16 z-20 sm:left-4 xl:top-3.5">
        <CommodityDropdown
          value={komoditas}
          onChange={handleChangeKomoditas}
          siagaCount={jumlahSiaga}
          showContohBadge
        />
      </div>

      {/* HUD Kanan-Atas: 1 dock ikon tunggal ringkas (Audio, Mesin Waktu, Kamera, Tabel 2D, Legenda) */}
      <div className="pointer-events-none fixed right-3 top-16 z-20 flex flex-col items-end gap-2 sm:right-4 xl:top-3.5">
        <div className="island-pill pointer-events-auto flex items-center gap-0.5 px-1.5 py-1">
          <MapAudioButton embedded />

          <button
            type="button"
            title="Mesin Waktu"
            aria-label="Buka atau tutup Mesin Waktu"
            onClick={() => {
              setTimeMachineOpen((v) => !v);
              setLegendOpen(false);
            }}
            className={`relative inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#42B883] ${
              timeMachineOpen || isTanggalHistoris
                ? 'bg-[#42B883] text-white'
                : 'text-[#285943] hover:bg-[#DDF2D7]'
            }`}
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            {isTanggalHistoris && !timeMachineOpen && (
              <span
                className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#FFCF56]"
                aria-hidden="true"
              />
            )}
          </button>

          <button
            type="button"
            title={
              cameraMode === 'third_person'
                ? 'Pindah ke Kamera Orbit'
                : 'Pindah ke Kamera Karakter'
            }
            aria-label={
              cameraMode === 'third_person'
                ? 'Pindah ke Kamera Orbit'
                : 'Pindah ke Kamera Karakter'
            }
            onClick={() => {
              const nextMode: CameraMode =
                cameraMode === 'third_person' ? 'orbit' : 'third_person';
              setCameraMode(nextMode);
              if (nextMode === 'orbit') {
                setFlyTarget(null);
              }
            }}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#42B883] ${
              cameraMode === 'orbit'
                ? 'bg-[#E1F3FF] text-[#145882]'
                : 'text-[#285943] hover:bg-[#DDF2D7]'
            }`}
          >
            {cameraMode === 'third_person' ? (
              <Globe2 className="h-4 w-4 text-[#65B9E8]" aria-hidden="true" />
            ) : (
              <Footprints className="h-4 w-4 text-[#42B883]" aria-hidden="true" />
            )}
          </button>

          {cameraMode === 'orbit' && (
            <button
              type="button"
              onClick={handleResetKamera}
              title="Reset Kamera"
              aria-label="Reset Kamera"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#285943] transition-colors hover:bg-[#DDF2D7] focus:outline-none focus:ring-2 focus:ring-[#42B883]"
            >
              <RotateCcw className="h-4 w-4 text-[#42B883]" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setModeTampilan('2d')}
            title="Lihat Tabel 2D"
            aria-label="Lihat Tabel 2D"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#285943] transition-colors hover:bg-[#DDF2D7] focus:outline-none focus:ring-2 focus:ring-[#42B883]"
          >
            <Table2 className="h-4 w-4 text-[#65B9E8]" aria-hidden="true" />
          </button>

          <button
            type="button"
            title="Legenda Risiko"
            aria-label="Buka atau tutup legenda risiko"
            onClick={() => {
              setLegendOpen((v) => !v);
              setTimeMachineOpen(false);
            }}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#42B883] ${
              legendOpen
                ? 'bg-[#42B883] text-white'
                : 'text-[#285943] hover:bg-[#DDF2D7]'
            }`}
          >
            <Info className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Popover Mesin Waktu (hanya muncul saat ikon Jam diklik) */}
        {timeMachineOpen && (
          <TimeMachineBar
            tanggalList={TANGGAL_HISTORIS_CONTOH}
            index={tanggalIdx}
            onChangeIndex={(idx) => {
              setTanggalIdx(idx);
              if (idx >= TANGGAL_HISTORIS_CONTOH.length - 1) {
                setTampilkanAktual(false);
              }
            }}
            tampilkanAktual={tampilkanAktual}
            onToggleAktual={() => setTampilkanAktual((v) => !v)}
          />
        )}

        {/* Popover Legenda Risiko (hanya muncul saat ikon Info diklik) */}
        {legendOpen && (
          <div className="island-panel pointer-events-auto w-56 space-y-2 p-3 text-xs">
            <div className="flex items-center justify-between font-extrabold text-[#285943]">
              <span>Legenda Risiko</span>
              <button
                type="button"
                aria-label="Tutup legenda"
                onClick={() => setLegendOpen(false)}
                className="text-[#527C63] hover:text-[#285943]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-1.5">
              {LEGENDA_RISIKO.map((item) => (
                <div key={item.risiko} className="flex items-center gap-2 font-bold text-[#285943]">
                  <span
                    className="inline-block h-3 w-3 shrink-0 rounded-full border border-[#285943]/30"
                    style={{ backgroundColor: item.warna }}
                    aria-hidden="true"
                  />
                  <span>{LABEL_RISIKO[item.risiko]}</span>
                </div>
              ))}
            </div>
            <p className="border-t border-[#E7F3DF] pt-1.5 text-[10px] text-[#527C63]">
              Desktop: WASD / Panah jalan · Shift cepat · E periksa · Klik pulau menuju lokasi.
            </p>
            {drawCalls !== null && (
              <p className="font-mono text-[10px] font-bold text-[#285943]">
                WebGL render: {drawCalls} draw calls
              </p>
            )}
          </div>
        )}
      </div>

      {/* HUD Kanan: Panel Detail & Simulator — TERTUTUP awal, baru muncul saat provinsi diperiksa */}
      {panelTerbuka && provinsiTerpilih && (
        <aside className="island-panel fixed bottom-16 right-3 z-20 max-h-[58vh] w-[calc(100%-1.5rem)] overflow-y-auto p-4 sm:bottom-auto sm:right-4 sm:top-28 sm:max-h-[calc(100vh-8.5rem)] sm:w-92 xl:top-16 xl:max-h-[calc(100vh-5.5rem)]">
          <div className="space-y-3">
            {/* Header Provinsi + tombol tutup */}
            <div className="flex items-start justify-between gap-2 border-b-2 border-[#E7F3DF] pb-2.5">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#42B883]" aria-hidden="true" />
                  <h1 className="text-base font-extrabold text-[#285943]">
                    {provinsiTerpilih.nama}
                  </h1>
                  <StatusBadge
                    status={provinsiTerpilih.risiko === 'tanpa_data' ? 'AKTUAL' : 'CONTOH'}
                  />
                </div>
                <p className="mt-0.5 text-[11px] font-semibold text-[#527C63]">
                  BPS {provinsiTerpilih.provinsiId} · {LABEL_KOMODITAS[provinsiTerpilih.komoditas]}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <RiskBadge risiko={provinsiTerpilih.risiko} />
                <button
                  type="button"
                  aria-label="Tutup panel provinsi"
                  onClick={() => setPanelTerbuka(false)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#F7FBEA] text-[#527C63] hover:bg-[#DDF2D7] hover:text-[#285943]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Tab Switcher: Detail vs Simulator Intervensi */}
            <div className="grid grid-cols-2 gap-1 rounded-full border border-[#D5EAC9] bg-[#F7FBEA] p-1">
              <button
                type="button"
                onClick={() => setPanelTab('detail')}
                className={`rounded-full py-1.5 text-xs font-extrabold transition-colors ${
                  panelTab === 'detail'
                    ? 'bg-[#42B883] text-white'
                    : 'text-[#527C63] hover:text-[#285943]'
                }`}
              >
                Detail &amp; Prakiraan
              </button>
              <button
                type="button"
                onClick={() => {
                  setPanelTab('simulator');
                  if (cameraMode === 'third_person') {
                    setCameraMode('orbit');
                  }
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-full py-1.5 text-xs font-extrabold transition-colors ${
                  panelTab === 'simulator'
                    ? 'bg-[#42B883] text-white'
                    : 'text-[#527C63] hover:text-[#285943]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Simulator</span>
              </button>
            </div>

            {panelTab === 'simulator' ? (
              <SimulatorPanel
                provinsi={provinsiTerpilih}
                komoditas={komoditas}
                tanggalAktif={tanggalAktif}
                semuaProvinsi={dataRingkasan}
                draft={effectiveDraft}
                konsumsiTon={konsumsiTon}
                savedScenarios={savedScenarios}
                activeSavedId={activeSavedId}
                onChangeDraft={setDraftSkenario}
                onChangeKonsumsiTon={setKonsumsiTon}
                onSaveScenario={(item) => {
                  setSavedScenarios((prev) => [...prev.slice(0, 2), item]);
                  setActiveSavedId(item.id);
                }}
                onSelectSaved={setActiveSavedId}
                onRemoveSaved={(id) => {
                  setSavedScenarios((prev) => prev.filter((x) => x.id !== id));
                  if (activeSavedId === id) setActiveSavedId(null);
                }}
              />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA] p-3">
                    <div className="text-[11px] font-bold text-[#527C63]">Harga Terakhir</div>
                    <div className="mt-0.5 font-mono text-sm font-extrabold text-[#285943]">
                      {formatRupiah(provinsiTerpilih.harga)}
                    </div>
                    <div className="mt-0.5 text-[10px] text-[#527C63]">
                      {formatTanggalIndonesia(provinsiTerpilih.tanggal)}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA] p-3">
                    <div className="text-[11px] font-bold text-[#527C63]">Selisih Median 30H</div>
                    <div className="mt-0.5 font-mono text-sm font-extrabold text-[#285943]">
                      {formatPersen(provinsiTerpilih.selisihMedian30h)}
                    </div>
                    <div className="mt-0.5 text-[10px] text-[#527C63]">
                      7 hari: {formatPersen(provinsiTerpilih.perubahan7h)}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#FFE0D4] bg-[#FFE5DC]/65 p-3">
                  <h2 className="text-[11px] font-extrabold uppercase tracking-wide text-[#9F3518]">
                    Mengapa Ditandai
                  </h2>
                  <ul className="mt-1.5 space-y-1 text-xs font-medium text-[#285943]">
                    {provinsiTerpilih.alasan.map((teks, idx) => (
                      <li key={idx}>• {teks}</li>
                    ))}
                  </ul>
                </div>

                {statusKeputusanTerpilih && (
                  <div
                    className={`flex items-center justify-between gap-2 rounded-2xl border p-2.5 text-xs ${
                      statusKeputusanTerpilih.ada
                        ? 'border-[#8ED081] bg-[#DDF2D7]/70 text-[#285943]'
                        : 'border-[#FF8A65] bg-[#FFE5DC]/80 text-[#9F3518]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-extrabold">
                      <ClipboardCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {statusKeputusanTerpilih.ada
                          ? `Keputusan: ${statusKeputusanTerpilih.status} (CONTOH)`
                          : `${statusKeputusanTerpilih.status} (CONTOH)`}
                      </span>
                    </div>
                    <Link
                      href="/keputusan"
                      className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#285943] hover:underline"
                    >
                      Rapor →
                    </Link>
                  </div>
                )}

                {mesinWaktuData && (
                  <div className="space-y-2 rounded-2xl border border-[#D5EAC9] bg-[#FFFFFF] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <TrendingUp className="h-3.5 w-3.5 text-[#6D5BD0]" aria-hidden="true" />
                        <h2 className="text-[11px] font-extrabold uppercase tracking-wide text-[#285943]">
                          Prakiraan Statistik
                        </h2>
                        <StatusBadge status="PREDIKSI" />
                      </div>
                      <div className="flex items-center gap-1 rounded-full bg-[#F7FBEA] p-0.5">
                        {([7, 14] as const).map((h) => (
                          <button
                            key={h}
                            type="button"
                            onClick={() => setHorizon(h)}
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                              horizon === h
                                ? 'bg-[#42B883] text-white'
                                : 'text-[#527C63] hover:text-[#285943]'
                            }`}
                          >
                            {h}H
                          </button>
                        ))}
                      </div>
                    </div>

                    <ProvinceForecastChart
                      deret={mesinWaktuData.deretSampaiT}
                      prakiraan={mesinWaktuData.prakiraan}
                      aktualSetelahT={mesinWaktuData.aktualSetelahT}
                      tampilkanAktualSetelahT={tampilkanAktual}
                    />

                    <p className="text-[10px] leading-snug text-[#527C63]">
                      Metode:{' '}
                      <strong className="text-[#285943]">{mesinWaktuData.prakiraan.metode}</strong>.
                      Data dipakai hanya sampai {formatTanggalIndonesia(tanggalAktif)}.
                    </p>
                  </div>
                )}

                <div className="space-y-2 rounded-2xl border border-[#C9BEFF] bg-[#F4F1FF] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#3F2E85]">
                      <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Ringkasan Asisten AI (LLM)</span>
                    </h2>
                    <StatusBadge status="CONTOH" />
                  </div>

                  {!activeAi ? (
                    <button
                      type="button"
                      onClick={handleMintaRingkasanAi}
                      className="w-full rounded-full border-2 border-[#3F2E85] bg-[#C9BEFF] px-3 py-1.5 text-xs font-extrabold text-[#281E5A] transition-colors hover:bg-[#b8aafb]"
                    >
                      Buat Ringkasan Analisis
                    </button>
                  ) : activeAi.loading ? (
                    <p className="text-xs font-semibold text-[#3F2E85]">
                      Menyusun ringkasan dari data provinsi...
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      <p className="whitespace-pre-line text-xs leading-relaxed text-[#281E5A]">
                        {activeAi.ringkasan}
                      </p>
                      <div className="flex items-center justify-between text-[10px] text-[#5B4B9E]">
                        <span>
                          {activeAi.tersedia
                            ? `Sumber: ${activeAi.penyedia}`
                            : 'Mode nonaktif / belum dikonfigurasi'}
                        </span>
                        <button
                          type="button"
                          onClick={handleMintaRingkasanAi}
                          className="font-bold underline"
                        >
                          Muat ulang
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </aside>
      )}

      {/* D-Pad Sentuh khusus mobile/layar kecil (hilang di desktop agar layar bersih) */}
      {cameraMode === 'third_person' && (
        <div
          aria-label="Kontrol gerak penjelajah"
          className="pointer-events-auto fixed bottom-16 left-3 z-20 grid grid-cols-3 gap-1 rounded-2xl border-2 border-[#CFE6C2] bg-white/95 p-1.5 shadow-md md:hidden"
        >
          <div />
          <button
            type="button"
            aria-label="Jalan ke utara"
            onPointerDown={() => setTouchMove(0, -1)}
            onPointerUp={() => setTouchMove(0, 0)}
            onPointerLeave={() => setTouchMove(0, 0)}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F7FBEA] text-[#285943] active:bg-[#42B883] active:text-white"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Jalan ke barat"
            onPointerDown={() => setTouchMove(-1, 0)}
            onPointerUp={() => setTouchMove(0, 0)}
            onPointerLeave={() => setTouchMove(0, 0)}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F7FBEA] text-[#285943] active:bg-[#42B883] active:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Jalan ke selatan"
            onPointerDown={() => setTouchMove(0, 1)}
            onPointerUp={() => setTouchMove(0, 0)}
            onPointerLeave={() => setTouchMove(0, 0)}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F7FBEA] text-[#285943] active:bg-[#42B883] active:text-white"
          >
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Jalan ke timur"
            onPointerDown={() => setTouchMove(1, 0)}
            onPointerUp={() => setTouchMove(0, 0)}
            onPointerLeave={() => setTouchMove(0, 0)}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F7FBEA] text-[#285943] active:bg-[#42B883] active:text-white"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* HUD Tengah-Bawah: 1 tombol aksi kuning fokus */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center px-3">
        {cameraMode === 'third_person' && provinsiTerdekat ? (
          <button
            type="button"
            onClick={() => handlePilihProvinsi(provinsiTerdekat.provinsiId)}
            className="island-btn pointer-events-auto flex items-center gap-2 bg-[#FFCF56] px-5 py-2.5 text-xs font-extrabold text-[#285943] hover:bg-[#ffd875] focus:outline-none focus:ring-2 focus:ring-[#42B883]"
          >
            <MapPin className="h-4 w-4 text-[#285943]" aria-hidden="true" />
            <span>
              Periksa {provinsiTerdekat.nama}
              {provinsiTerdekat.selisihMedian30h !== null
                ? ` (${formatPersen(provinsiTerdekat.selisihMedian30h)})`
                : ' (Data tidak tersedia)'}{' '}
              · Tekan &apos;E&apos; atau Ketuk
            </span>
          </button>
        ) : sorotanSiaga ? (
          <button
            type="button"
            onClick={() =>
              cameraMode === 'third_person'
                ? handleWalkToProvince(sorotanSiaga.provinsiId)
                : handlePilihProvinsi(sorotanSiaga.provinsiId)
            }
            className="island-btn pointer-events-auto flex items-center gap-2 bg-[#FFCF56] px-5 py-2.5 text-xs font-extrabold text-[#285943] hover:bg-[#ffd875] focus:outline-none focus:ring-2 focus:ring-[#42B883]"
          >
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#FF8A65]" aria-hidden="true" />
            <span>
              {cameraMode === 'third_person'
                ? `Berlayar ke Pulau Siaga: ${sorotanSiaga.nama}`
                : `Terbang ke Siaga: ${sorotanSiaga.nama} (${formatPersen(sorotanSiaga.selisihMedian30h)})`}
            </span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
