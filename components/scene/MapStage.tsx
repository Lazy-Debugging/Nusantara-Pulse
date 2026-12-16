'use client';

import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Bot,
  ClipboardCheck,
  Clock,
  Compass,
  Footprints,
  Globe2,
  HelpCircle,
  Info,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Table2,
  TrendingUp,
  X,
} from 'lucide-react';
import type {
  CatatanKeputusan,
  Komoditas,
  RingkasanProvinsi,
  Risiko,
  Skenario,
} from '@/lib/types';
import {
  DAFTAR_KOMODITAS,
  formatPersen,
  formatRupiah,
  formatTanggalIndonesia,
  getTanggalHariIniWib,
  LABEL_KOMODITAS,
  LABEL_RISIKO,
} from '@/lib/format';
import { selisihHariKalender } from '@/lib/model/peringatan';
import { useAppStore } from '@/lib/store';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ProvinceTable2D } from '@/components/ui/ProvinceTable2D';
import { ProvinceForecastChart } from '@/components/ui/ProvinceForecastChart';
import { CloudTransition } from '@/components/ui/CloudTransition';
import { MapAudioButton } from '@/components/ui/MapAudioButton';
import { CommodityDropdown } from '@/components/ui/CommodityDropdown';
import { TimeMachineBar } from '@/components/ui/TimeMachineBar';
import { MobileThumbstick } from '@/components/ui/MobileThumbstick';
import { ProvinceSearchPopover } from '@/components/ui/ProvinceSearchPopover';
import { MapOnboardingModal } from '@/components/ui/MapOnboardingModal';
import { OfficialSupportDataCard } from '@/components/ui/OfficialSupportDataCard';
import {
  SimulatorPanel,
  type SavedScenarioItem,
} from '@/components/ui/SimulatorPanel';
import type { ProvinceGeoModel } from '@/components/scene/geo/indonesiaGeo';
import {
  hitungTinggiProvinsi,
  type CameraMode,
} from '@/components/scene/NusantaraMapCanvas';
import { useSharedScene } from '@/components/scene/SharedSceneHost';
import type {
  DecisionPin3D,
  SimulationVisual3D,
} from '@/components/scene/SimulationOverlay3D';
import {
  getKandidatAsalFdp,
  getKonsumsiDefaultTon,
  getPrakiraanMesinWaktu,
  getRingkasanPadaTanggal,
  jalankanSimulasiMurni,
  TANGGAL_HISTORIS_PIHPS,
  TANGGAL_TERAKHIR_PIHPS,
} from '@/components/scene/data/timeMachineHelper';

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
      alasan: [
        'Data tidak tersedia di PIHPS Nasional (provinsi pemekaran belum dipisahkan dalam survei PIHPS).',
      ],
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
  const panduanPetaSudahDilihat = useAppStore((s) => s.panduanPetaSudahDilihat);
  const setPanduanPetaSudahDilihat = useAppStore((s) => s.setPanduanPetaSudahDilihat);

  const [modeTampilan, setModeTampilan] = useState<'3d' | '2d'>('3d');
  const [cameraMode, setCameraMode] = useState<CameraMode>('third_person');
  const [panelTab, setPanelTab] = useState<'detail' | 'simulator'>('detail');
  const [horizon, setHorizon] = useState<7 | 14>(7);
  const [tanggalIdx, setTanggalIdx] = useState<number>(TANGGAL_HISTORIS_PIHPS.length - 1);
  const [tampilkanAktual, setTampilkanAktual] = useState<boolean>(false);
  const [catatanKeputusanList, setCatatanKeputusanList] = useState<CatatanKeputusan[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/keputusan', { cache: 'no-store' })
      .then((res) => res.json() as Promise<{ catatan?: CatatanKeputusan[] }>)
      .then((json) => {
        if (!cancelled && Array.isArray(json.catatan)) {
          setCatatanKeputusanList(json.catatan);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Progressive disclosure: panel inspektor, Mesin Waktu, pencarian, & legenda TERTUTUP saat baru masuk
  const [panelTerbuka, setPanelTerbuka] = useState<boolean>(false);
  const [timeMachineOpen, setTimeMachineOpen] = useState<boolean>(false);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [legendOpen, setLegendOpen] = useState<boolean>(false);
  const [guideOpen, setGuideOpen] = useState<boolean>(false);

  const {
    geoModels,
    geoLoading,
    geoError,
    webglTersedia,
    canvasFailed,
    sceneReady,
    touchMoveRef,
    setPetaSceneState,
  } = useSharedScene();

  const [nearProvinceId, setNearProvinceId] = useState<string | null>(null);
  const [walkTarget, setWalkTarget] = useState<[number, number] | null>(null);
  const [flyTarget, setFlyTarget] = useState<[number, number] | null>(null);
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [drawCalls, setDrawCalls] = useState<number | null>(null);
  // Jika kanvas 3D bersama sudah siap (masuk dari Beranda), langsung tukik mulus ke karakter tanpa tirai awan
  const [introAktif, setIntroAktif] = useState<boolean>(() => !sceneReady);
  const [aiState, setAiState] = useState<AiSummaryState | null>(null);
  const deepLinkAppliedRef = useRef<boolean>(false);

  const [konsumsiTon, setKonsumsiTon] = useState<number>(() => getKonsumsiDefaultTon(komoditas));
  const [savedScenarios, setSavedScenarios] = useState<SavedScenarioItem[]>([]);
  const [activeSavedId, setActiveSavedId] = useState<string | null>(null);
  const [draftSkenario, setDraftSkenario] = useState<Skenario>({
    jenis: 'fdp',
    provinsiId: '13',
    komoditas,
    tanggal: TANGGAL_TERAKHIR_PIHPS,
    volumeTon: 24,
    asalProvinsiId: '35',
    elastisitas: { rendah: -0.3, tengah: -0.5, tinggi: -0.7 },
    tarifPerTonKm: 1800,
  });

  const tanggalAktif =
    TANGGAL_HISTORIS_PIHPS[tanggalIdx] ?? TANGGAL_TERAKHIR_PIHPS;
  const isTanggalHistoris = tanggalIdx < TANGGAL_HISTORIS_PIHPS.length - 1;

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

  // Tampilkan panduan & pertanyaan "Mau mencari komoditas apa?" saat pertama masuk /peta (kecuali dari deep-link provinsi)
  useEffect(() => {
    if (introAktif || panduanPetaSudahDilihat || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.has('provinsi')) {
      setPanduanPetaSudahDilihat(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setGuideOpen(true);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [introAktif, panduanPetaSudahDilihat, setPanduanPetaSudahDilihat]);

  const handleTutupPanduan = useCallback(() => {
    setGuideOpen(false);
    setPanduanPetaSudahDilihat(true);
  }, [setPanduanPetaSudahDilihat]);

  // Dukungan tombol "Lihat di peta" (/peta?provinsi=13&komoditas=cabai_merah) dari Rapor Keputusan
  useEffect(() => {
    if (deepLinkAppliedRef.current || !geoModels || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const provParam = params.get('provinsi');
    const komParam = params.get('komoditas') as Komoditas | null;
    if (!provParam) return;
    const targetGeo = geoModels.find((g) => g.provinsiId === provParam);
    if (!targetGeo) return;
    deepLinkAppliedRef.current = true;
    const timer = window.setTimeout(() => {
      if (komParam && DAFTAR_KOMODITAS.includes(komParam)) {
        setKomoditas(komParam);
        setKonsumsiTon(getKonsumsiDefaultTon(komParam));
      }
      catatJelajahProvinsi(targetGeo.provinsiId);
      setSavedScenarios([]);
      setActiveSavedId(null);
      setCameraMode('orbit');
      setFlyTarget(targetGeo.centroid);
      setPanelTerbuka(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [geoModels, catatJelajahProvinsi, setKomoditas]);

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
    let asalAman = draftSkenario.asalProvinsiId;
    if (jenisAman === 'fdp') {
      const kandidat = getKandidatAsalFdp(provId, dataRingkasan);
      const asalValid = kandidat.some((k) => k.provinsiId === asalAman);
      if (!asalAman || asalAman === provId || !asalValid) {
        asalAman = kandidat[0]?.provinsiId ?? (provId === '35' ? '33' : '35');
      }
    } else {
      asalAman = undefined;
    }
    return {
      ...draftSkenario,
      jenis: jenisAman,
      provinsiId: provId,
      komoditas,
      tanggal: tanggalAktif,
      asalProvinsiId: asalAman,
    };
  }, [draftSkenario, provinsiTerpilih, komoditas, tanggalAktif, dataRingkasan]);

  const simulationVisual = useMemo<SimulationVisual3D | null>(() => {
    if (!panelTerbuka || panelTab !== 'simulator' || !geoModels || !provinsiTerpilih) return null;

    const saved = savedScenarios.find((s) => s.id === activeSavedId);
    const skenarioAktif = saved ? saved.skenario : effectiveDraft;
    const hasilAktif = saved
      ? saved.hasil
      : jalankanSimulasiMurni(skenarioAktif, konsumsiTon);

    const targetGeo = geoModels.find((g) => g.provinsiId === skenarioAktif.provinsiId);
    const targetRing = dataRingkasan.find((r) => r.provinsiId === skenarioAktif.provinsiId);
    if (!targetGeo || !targetRing || !hasilAktif.perubahanHargaPersen) return null;

    const beforeH = hitungTinggiProvinsi(targetRing);
    const perubahan = hasilAktif.perubahanHargaPersen.tengah;
    const selisihBaru = (targetRing.selisihMedian30h ?? 0) + perubahan;
    const afterH = Math.max(0.18, Math.min(beforeH, 0.22 + Math.max(0, selisihBaru) * 0.028));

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

  // Penanda status keputusan pada provinsi Siaga (terhubung ke Rapor Keputusan Supabase / API)
  const tanggalAcuanUmur = isTanggalHistoris ? tanggalAktif : getTanggalHariIniWib();

  const decisionPins = useMemo<DecisionPin3D[]>(() => {
    if (!geoModels) return [];
    const pins: DecisionPin3D[] = [];
    for (const ring of dataRingkasan) {
      if (ring.risiko !== 'siaga') continue;
      const geo = geoModels.find((g) => g.provinsiId === ring.provinsiId);
      if (!geo) continue;

      const catatan = catatanKeputusanList.find(
        (c) =>
          c.skenario.provinsiId === ring.provinsiId && c.skenario.komoditas === komoditas,
      );
      const umurHari = ring.tanggal
        ? Math.max(1, selisihHariKalender(ring.tanggal, tanggalAcuanUmur))
        : 1;
      const topY = 0.05 + hitungTinggiProvinsi(ring);
      pins.push({
        provinsiId: ring.provinsiId,
        nama: ring.nama,
        centroid: geo.centroid,
        topY,
        statusTindakLanjut: catatan ? catatan.status : 'belum_ditindaklanjuti',
        umurHari,
      });
    }
    return pins;
  }, [geoModels, dataRingkasan, komoditas, catatanKeputusanList, tanggalAcuanUmur]);

  const statusKeputusanTerpilih = useMemo(() => {
    if (!provinsiTerpilih || provinsiTerpilih.risiko !== 'siaga') return null;
    const catatan = catatanKeputusanList.find(
      (c) =>
        c.skenario.provinsiId === provinsiTerpilih.provinsiId &&
        c.skenario.komoditas === komoditas,
    );
    const umurHari = provinsiTerpilih.tanggal
      ? Math.max(1, selisihHariKalender(provinsiTerpilih.tanggal, tanggalAcuanUmur))
      : 1;
    return catatan
      ? { status: catatan.status, ada: true as const }
      : {
          status: isTanggalHistoris
            ? `Belum ditindaklanjuti per ${formatTanggalIndonesia(tanggalAktif)}`
            : `Belum ditindaklanjuti · ${umurHari} hari`,
          ada: false as const,
        };
  }, [
    provinsiTerpilih,
    komoditas,
    catatanKeputusanList,
    tanggalAcuanUmur,
    isTanggalHistoris,
    tanggalAktif,
  ]);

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
      if (id !== selectedId) {
        setSavedScenarios([]);
        setActiveSavedId(null);
      }
      catatJelajahProvinsi(id);
      setPanelTerbuka(true);
      setLegendOpen(false);
      setSearchOpen(false);
      const geo = geoModels?.find((g) => g.provinsiId === id);
      if (geo && cameraMode === 'orbit') {
        setFlyTarget(geo.centroid);
      }
    },
    [catatJelajahProvinsi, geoModels, cameraMode, selectedId],
  );

  const handleLompatProvinsi = useCallback(
    (id: string) => {
      if (id !== selectedId) {
        setSavedScenarios([]);
        setActiveSavedId(null);
      }
      catatJelajahProvinsi(id);
      setPanelTerbuka(true);
      setSearchOpen(false);
      setLegendOpen(false);
      setTimeMachineOpen(false);
      const geo = geoModels?.find((g) => g.provinsiId === id);
      if (!geo) return;
      if (cameraMode === 'orbit') {
        setFlyTarget(geo.centroid);
      } else {
        setWalkTarget(geo.centroid);
      }
    },
    [catatJelajahProvinsi, geoModels, cameraMode, selectedId],
  );

  const handleWalkToProvince = useCallback(
    (provinsiId: string, centroid?: [number, number]) => {
      if (provinsiId !== selectedId) {
        setSavedScenarios([]);
        setActiveSavedId(null);
      }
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
    [catatJelajahProvinsi, geoModels, nearProvinceId, selectedId],
  );

  const handleReachTarget = useCallback(() => {
    setWalkTarget(null);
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
          statusData: 'AKTUAL',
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

  // Sinkronkan state interaktif /peta ke kanvas 3D persisten di SharedSceneHost
  useEffect(() => {
    setPetaSceneState({
      data: dataRingkasan,
      selectedId: panelTerbuka ? (provinsiTerpilih?.provinsiId ?? null) : null,
      nearProvinceId,
      resetSignal,
      cameraMode,
      flyTarget,
      walkTarget,
      simulationVisual,
      decisionPins,
      hideCanvasFor2D: modeTampilan === '2d',
      onSelect: handlePilihProvinsi,
      onNearProvinceChange: setNearProvinceId,
      onReachTarget: handleReachTarget,
      onIslandClickWalk: handleWalkToProvince,
      onRenderStats: setDrawCalls,
    });
  }, [
    setPetaSceneState,
    dataRingkasan,
    panelTerbuka,
    provinsiTerpilih?.provinsiId,
    nearProvinceId,
    resetSignal,
    cameraMode,
    flyTarget,
    walkTarget,
    simulationVisual,
    decisionPins,
    modeTampilan,
    handlePilihProvinsi,
    handleReachTarget,
    handleWalkToProvince,
  ]);

  useEffect(() => {
    return () => {
      setPetaSceneState(null);
    };
  }, [setPetaSceneState]);

  if (modeTampilan === '2d' || !webglTersedia || canvasFailed) {
    return (
      <div className="pointer-events-auto relative min-h-[100dvh] bg-[#F7FBEA]">
        <div className="mx-auto max-w-7xl space-y-4 px-3 pb-24 pt-4 sm:px-6 md:pb-10 md:pt-20">
          <div className="island-card flex flex-wrap items-center justify-between gap-3 p-4">
            <CommodityDropdown
              value={komoditas}
              onChange={handleChangeKomoditas}
              siagaCount={jumlahSiaga}
              dataStatus="AKTUAL"
            />

            {webglTersedia && !canvasFailed && (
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

          {(!webglTersedia || canvasFailed) && (
            <div className="island-card border-[#FFCF56] bg-[#FFF2C7] p-3 text-xs font-semibold text-[#7A5600]">
              Kanvas WebGL 3D tidak tersedia pada perangkat ini. Menampilkan daftar 2D untuk{' '}
              {dataRingkasan.length} provinsi sebagai alternatif aksesibel.
            </div>
          )}

          <ProvinceTable2D
            data={dataRingkasan}
            selectedId={provinsiTerpilih?.provinsiId ?? null}
            onSelect={(id) => {
              handlePilihProvinsi(id);
              if (webglTersedia && !canvasFailed) {
                setModeTampilan('3d');
              }
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none relative h-[100dvh] min-h-[520px] w-full overflow-hidden">
      {/* Tirai awan hanya aktif saat memuat langsung /peta; dari Beranda langsung menukik mulus ke karakter */}
      <CloudTransition visible={introAktif} onSkip={() => setIntroAktif(false)} />

      {/* How-To Guide & Pilihan Komoditas saat membuka peta */}
      <MapOnboardingModal
        open={guideOpen && !introAktif}
        komoditasAktif={komoditas}
        tanggalAktif={tanggalAktif}
        onSelectKomoditas={handleChangeKomoditas}
        onClose={handleTutupPanduan}
      />

      {geoError && (
        <div className="pointer-events-auto flex h-full flex-col items-center justify-center gap-3 bg-[#FFE5DC] p-6 text-center">
          <p className="text-sm font-bold text-[#9F3518]">{geoError}</p>
          <button
            type="button"
            onClick={() => setModeTampilan('2d')}
            className="island-btn bg-[#42B883] px-4 py-2 text-xs font-extrabold text-white"
          >
            Buka Tabel 2D
          </button>
        </div>
      )}

      {/* HUD Atas: 1 baris responsif (kiri komoditas + kanan dock ikon, z-40 agar popover Mesin Waktu/Cari/Legenda selalu di atas panel detail) */}
      <div className="pointer-events-none fixed inset-x-2.5 top-2.5 z-40 flex items-start justify-between gap-2 sm:inset-x-4 md:top-16 xl:top-3.5">
        <div className="min-w-0 shrink">
          <CommodityDropdown
            value={komoditas}
            onChange={handleChangeKomoditas}
            siagaCount={jumlahSiaga}
            dataStatus="AKTUAL"
          />
        </div>

        <div className="flex shrink-0 flex-col items-end gap-2">
          <div className="island-pill pointer-events-auto flex items-center gap-0.5 px-1 py-1 sm:px-1.5">
            <button
              type="button"
              title="Cari 38 Provinsi"
              aria-label="Cari dan lompat ke provinsi"
              onClick={() => {
                setSearchOpen((v) => !v);
                setTimeMachineOpen(false);
                setLegendOpen(false);
              }}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#42B883] sm:h-8 sm:w-8 ${
                searchOpen
                  ? 'bg-[#42B883] text-white'
                  : 'text-[#285943] hover:bg-[#DDF2D7]'
              }`}
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            <MapAudioButton
              embedded
              onOpen={() => {
                setSearchOpen(false);
                setTimeMachineOpen(false);
                setLegendOpen(false);
              }}
            />

            <button
              type="button"
              title="Mesin Waktu"
              aria-label="Buka atau tutup Mesin Waktu"
              onClick={() => {
                setTimeMachineOpen((v) => !v);
                setSearchOpen(false);
                setLegendOpen(false);
              }}
              className={`relative inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#42B883] sm:h-8 sm:w-8 ${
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
              className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#42B883] sm:h-8 sm:w-8 ${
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
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#285943] transition-colors hover:bg-[#DDF2D7] focus:outline-none focus:ring-2 focus:ring-[#42B883] sm:h-8 sm:w-8"
              >
                <RotateCcw className="h-4 w-4 text-[#42B883]" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setModeTampilan('2d')}
              title="Lihat Tabel 2D"
              aria-label="Lihat Tabel 2D"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#285943] transition-colors hover:bg-[#DDF2D7] focus:outline-none focus:ring-2 focus:ring-[#42B883] sm:h-8 sm:w-8"
            >
              <Table2 className="h-4 w-4 text-[#65B9E8]" aria-hidden="true" />
            </button>

            <button
              type="button"
              title="Legenda Risiko"
              aria-label="Buka atau tutup legenda risiko"
              onClick={() => {
                setLegendOpen((v) => !v);
                setSearchOpen(false);
                setTimeMachineOpen(false);
              }}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#42B883] sm:h-8 sm:w-8 ${
                legendOpen
                  ? 'bg-[#42B883] text-white'
                  : 'text-[#285943] hover:bg-[#DDF2D7]'
              }`}
            >
              <Info className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              title="Panduan & Pilih Komoditas"
              aria-label="Buka panduan cara menggunakan peta dan pilih komoditas"
              onClick={() => {
                setGuideOpen(true);
                setSearchOpen(false);
                setTimeMachineOpen(false);
                setLegendOpen(false);
              }}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#42B883] sm:h-8 sm:w-8 ${
                guideOpen
                  ? 'bg-[#42B883] text-white'
                  : 'text-[#285943] hover:bg-[#DDF2D7]'
              }`}
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Popover Cari & Lompat ke 38 Provinsi (solusi akses cepat provinsi kecil seperti DKI Jakarta & DIY) */}
          {searchOpen && (
            <div className="fixed inset-x-3 top-14 z-30 flex justify-end sm:static sm:inset-auto">
              <ProvinceSearchPopover
                provinces={dataRingkasan}
                selectedId={provinsiTerpilih?.provinsiId ?? null}
                onSelectProvince={handleLompatProvinsi}
                onClose={() => setSearchOpen(false)}
              />
            </div>
          )}

          {/* Popover Mesin Waktu (responsif penuh lebar di HP) */}
          {timeMachineOpen && (
            <div className="fixed inset-x-3 top-14 z-30 flex justify-end sm:static sm:inset-auto">
              <TimeMachineBar
                tanggalList={TANGGAL_HISTORIS_PIHPS}
                index={tanggalIdx}
                onChangeIndex={(idx) => {
                  setTanggalIdx(idx);
                  if (idx >= TANGGAL_HISTORIS_PIHPS.length - 1) {
                    setTampilkanAktual(false);
                  }
                }}
                tampilkanAktual={tampilkanAktual}
                onToggleAktual={() => setTampilkanAktual((v) => !v)}
              />
            </div>
          )}

          {/* Popover Legenda Risiko (responsif rapi di HP) */}
          {legendOpen && (
            <div className="fixed inset-x-3 top-14 z-30 flex justify-end sm:static sm:inset-auto">
              <div className="island-panel pointer-events-auto w-full max-w-xs space-y-2 p-3 text-xs sm:w-56">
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
                  Seret peta atau tekan Q/R untuk putar kamera karakter (C reset sudut). Pakai ikon
                  Cari untuk lompat cepat ke provinsi kecil seperti DKI Jakarta &amp; DIY.
                </p>
                {drawCalls !== null && (
                  <p className="font-mono text-[10px] font-bold text-[#285943]">
                    WebGL render: {drawCalls} draw calls
                  </p>
                )}
                <p className="border-t border-[#E7F3DF] pt-1.5 text-[10px] font-semibold text-[#527C63]">
                  Karya mahasiswa TECHCOMFEST 2027 ·{' '}
                  <strong className="text-[#285943]">bukan situs resmi pemerintah</strong>.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* HUD Detail & Simulator — Bottom Sheet penuh di HP (tepat di atas navbar bawah), panel kanan di desktop */}
      {panelTerbuka && provinsiTerpilih && (
        <aside className="island-panel pointer-events-auto fixed inset-x-2.5 bottom-[calc(4.15rem+env(safe-area-inset-bottom))] z-30 max-h-[68dvh] overflow-y-auto p-4 md:inset-x-auto md:bottom-auto md:right-4 md:top-28 md:z-20 md:max-h-[calc(100vh-8.5rem)] md:w-92 xl:top-16 xl:max-h-[calc(100vh-5.5rem)]">
          {/* Pegangan visual bottom sheet di HP */}
          <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-[#CFE6C2] md:hidden" aria-hidden="true" />
          <div className="space-y-3">
            {/* Header Provinsi + tombol tutup */}
            <div className="flex items-start justify-between gap-2 border-b-2 border-[#E7F3DF] pb-2.5">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#42B883]" aria-hidden="true" />
                  <h1 className="text-base font-extrabold text-[#285943]">
                    {provinsiTerpilih.nama}
                  </h1>
                  {provinsiTerpilih.harga !== null && <StatusBadge status="AKTUAL" />}
                </div>
                <p className="mt-0.5 text-[11px] font-semibold text-[#527C63]">
                  BPS {provinsiTerpilih.provinsiId} · {LABEL_KOMODITAS[provinsiTerpilih.komoditas]} · PIHPS BI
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
                      href={
                        statusKeputusanTerpilih.ada
                          ? '/keputusan'
                          : `/keputusan?catat=1&provinsi=${provinsiTerpilih.provinsiId}&komoditas=${komoditas}`
                      }
                      className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#285943] hover:underline"
                    >
                      {statusKeputusanTerpilih.ada ? 'Rapor →' : 'Catat →'}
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

                    {isTanggalHistoris && (
                      <button
                        type="button"
                        onClick={() => setTampilkanAktual((v) => !v)}
                        className={`w-full rounded-full border px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
                          tampilkanAktual
                            ? 'border-[#FF8A65] bg-[#FFE5DC] text-[#9F3518]'
                            : 'border-[#65B9E8] bg-[#E1F3FF] text-[#145882] hover:bg-[#cde9fc]'
                        }`}
                      >
                        {tampilkanAktual
                          ? 'Sembunyikan yang Sebenarnya Terjadi'
                          : 'Tampilkan yang Sebenarnya Terjadi'}
                      </button>
                    )}

                    <p className="text-[10px] leading-snug text-[#527C63]">
                      Metode:{' '}
                      <strong className="text-[#285943]">{mesinWaktuData.prakiraan.metode}</strong>{' '}
                      (MAPE {mesinWaktuData.prakiraan.mape.toFixed(2).replace('.', ',')}% vs Naif{' '}
                      {mesinWaktuData.prakiraan.mapeNaif.toFixed(2).replace('.', ',')}%). Data
                      dipakai hanya sampai {formatTanggalIndonesia(tanggalAktif)}.
                    </p>
                  </div>
                )}

                <div className="space-y-2 rounded-2xl border border-[#C9BEFF] bg-[#F4F1FF] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#3F2E85]">
                      <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Ringkasan Asisten AI (LLM)</span>
                    </h2>
                    <StatusBadge status="PREDIKSI" />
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

                <OfficialSupportDataCard
                  provinsiId={provinsiTerpilih.provinsiId}
                  namaProvinsi={provinsiTerpilih.nama}
                  komoditas={komoditas}
                />
              </>
            )}
          </div>
        </aside>
      )}

      {/* Thumbstick 360° bergaya Roblox khusus HP / layar sentuh (tersembunyi saat panel detail terbuka di HP) */}
      {cameraMode === 'third_person' && !panelTerbuka && (
        <MobileThumbstick onMove={setTouchMove} />
      )}

      {/* HUD Aksi Kuning: di HP duduk di samping thumbstick di atas navbar bawah; di desktop di tengah bawah */}
      <div
        className={`pointer-events-none fixed z-20 flex px-2 md:inset-x-0 md:bottom-4 md:justify-center md:px-3 ${
          panelTerbuka ? 'hidden md:flex' : ''
        } ${
          cameraMode === 'third_person'
            ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-[6.6rem] right-2 justify-end md:left-0 md:right-0'
            : 'inset-x-0 bottom-[calc(4.45rem+env(safe-area-inset-bottom))] justify-center'
        }`}
      >
        {cameraMode === 'third_person' && provinsiTerdekat ? (
          <button
            type="button"
            onClick={() => handlePilihProvinsi(provinsiTerdekat.provinsiId)}
            className="island-btn pointer-events-auto flex max-w-full items-center gap-1.5 bg-[#FFCF56] px-3.5 py-2 text-[11px] font-extrabold text-[#285943] hover:bg-[#ffd875] focus:outline-none focus:ring-2 focus:ring-[#42B883] sm:gap-2 sm:px-5 sm:py-2.5 sm:text-xs"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#285943] sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="truncate">
              Periksa {provinsiTerdekat.nama}
              {provinsiTerdekat.selisihMedian30h !== null
                ? ` (${formatPersen(provinsiTerdekat.selisihMedian30h)})`
                : ''}
              <span className="hidden md:inline"> · Tekan &apos;E&apos; atau Ketuk</span>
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
            className="island-btn pointer-events-auto flex max-w-full items-center gap-1.5 bg-[#FFCF56] px-3.5 py-2 text-[11px] font-extrabold text-[#285943] hover:bg-[#ffd875] focus:outline-none focus:ring-2 focus:ring-[#42B883] sm:gap-2 sm:px-5 sm:py-2.5 sm:text-xs"
          >
            <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-[#FF8A65]" aria-hidden="true" />
            <span className="truncate">
              {cameraMode === 'third_person'
                ? `Ke Siaga: ${sorotanSiaga.nama}`
                : `Terbang ke Siaga: ${sorotanSiaga.nama} (${formatPersen(sorotanSiaga.selisihMedian30h)})`}
            </span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
