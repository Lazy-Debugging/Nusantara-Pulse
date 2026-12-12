'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import {
  Component,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import * as THREE from 'three';
import type { Komoditas, RingkasanProvinsi } from '@/lib/types';
import { getRingkasan } from '@/lib/data';
import { FIXTURE_CATATAN_KEPUTUSAN } from '@/lib/data/fixtures';
import { useIndonesiaGeo } from '@/components/scene/geo/useIndonesiaGeo';
import type { ProvinceGeoModel } from '@/components/scene/geo/indonesiaGeo';
import type { CameraMode, StoryCameraWaypoint } from '@/components/scene/NusantaraMapCanvas';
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
    loading: () => <div className="h-full w-full bg-[#65B9E8]" />,
  },
);

export interface PetaSceneBridgeState {
  data: RingkasanProvinsi[];
  selectedId: string | null;
  nearProvinceId: string | null;
  resetSignal: number;
  cameraMode: CameraMode;
  flyTarget: [number, number] | null;
  walkTarget: [number, number] | null;
  simulationVisual: SimulationVisual3D | null;
  decisionPins: DecisionPin3D[];
  hideCanvasFor2D: boolean;
  onSelect: (provinsiId: string) => void;
  onNearProvinceChange: (provinsiId: string | null) => void;
  onReachTarget: () => void;
  onIslandClickWalk: (provinsiId: string, centroid: [number, number]) => void;
  onRenderStats: (calls: number) => void;
  onIntroComplete?: () => void;
}

interface SharedSceneContextValue {
  geoModels: ProvinceGeoModel[] | null;
  geoLoading: boolean;
  geoError: string | null;
  webglTersedia: boolean;
  canvasFailed: boolean;
  sceneReady: boolean;
  homeBeat: number;
  setHomeBeat: (beat: number) => void;
  storyProgressRef: React.MutableRefObject<number>;
  touchMoveRef: React.MutableRefObject<{ x: number; z: number }>;
  setPetaSceneState: (state: PetaSceneBridgeState | null) => void;
}

const SharedSceneContext = createContext<SharedSceneContextValue | null>(null);

export function useSharedScene(): SharedSceneContextValue {
  const ctx = useContext(SharedSceneContext);
  if (!ctx) {
    throw new Error('useSharedScene harus dipanggil di dalam SharedSceneHost');
  }
  return ctx;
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

class CanvasErrorBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { hasError: boolean }
> {
  override state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  override componentDidCatch() {
    this.props.onError();
  }

  override render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

function CanvasLifecycleNotifier({ onUnmount }: { onUnmount: () => void }) {
  useEffect(() => {
    return () => {
      onUnmount();
    };
  }, [onUnmount]);
  return null;
}

export function SceneMain({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isSceneRoute = pathname === '/' || pathname === '/peta';
  return (
    <main className={isSceneRoute ? 'pointer-events-none relative z-10 flex-1' : 'relative z-10 flex-1'}>
      {children}
    </main>
  );
}

export function SharedSceneHost({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isHomeRoute = pathname === '/';
  const isPetaRoute = pathname === '/peta';
  const isSceneRoute = isHomeRoute || isPetaRoute;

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

  const { models: geoModels, loading: geoLoading, error: geoError } = useIndonesiaGeo();

  const [sceneReady, setSceneReady] = useState<boolean>(false);
  const [canvasFailed, setCanvasFailed] = useState<boolean>(false);
  const [homeBeat, setHomeBeat] = useState<number>(0);
  const [petaState, setPetaState] = useState<PetaSceneBridgeState | null>(null);
  const [returningFromPeta, setReturningFromPeta] = useState<boolean>(false);

  const storyProgressRef = useRef<number>(0);
  const touchMoveRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const sharedLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0.1, 0.25));
  const prevPathRef = useRef<string>(pathname);

  useEffect(() => {
    const prev = prevPathRef.current;
    prevPathRef.current = pathname;
    if (prev === '/peta' && pathname === '/') {
      const id = window.setTimeout(() => setReturningFromPeta(true), 0);
      return () => window.clearTimeout(id);
    }
    if (pathname !== '/') {
      const id = window.setTimeout(() => setReturningFromPeta(false), 0);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [pathname]);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handleCanvasUnmount = useCallback(() => {
    setSceneReady(false);
  }, []);

  const handleCanvasError = useCallback(() => {
    setCanvasFailed(true);
  }, []);

  // Data default untuk panggung Beranda (Cabai Merah 38 provinsi)
  const homeData38 = useMemo(
    () => (geoModels ? gabungRingkasan38(geoModels, 'cabai_merah') : []),
    [geoModels],
  );

  // 4 titik kamera Beranda (adaptif Desktop & Mobile)
  const storyWaypoints = useMemo<StoryCameraWaypoint[]>(() => {
    const kalbar = geoModels?.find((m) => m.provinsiId === '61');
    const jatim = geoModels?.find((m) => m.provinsiId === '35');
    const sulsel = geoModels?.find((m) => m.provinsiId === '73');

    const kx = kalbar?.centroid[0] ?? -4.4;
    const kz = kalbar?.centroid[1] ?? -1.0;
    const jx = jatim?.centroid[0] ?? -3.0;
    const jz = jatim?.centroid[1] ?? 4.0;
    const sx = sulsel?.centroid[0] ?? 1.2;
    const sz = sulsel?.centroid[1] ?? 1.8;

    const midX = (kx + jx) / 2;
    const midZ = (kz + jz) / 2;

    if (isCompact) {
      return [
        { position: [-5.2, 17.6, 22.8], target: [-5.2, 0.1, -1.2] },
        { position: [kx, 9.2, kz + 11.2], target: [kx, 0.45, kz - 2.1] },
        { position: [midX + 0.4, 10.8, midZ + 14.4], target: [midX, 0.45, midZ - 2.3] },
        { position: [sx - 2.2, 12.4, sz + 15.6], target: [sx - 2.2, 0.35, sz - 2.3] },
      ];
    }

    return [
      { position: [0, 19.2, 25.6], target: [0, 0.1, 0.5] },
      { position: [kx - 2.0, 8.4, kz + 10.4], target: [kx - 1.7, 0.55, kz - 0.2] },
      { position: [midX - 2.8, 10.0, midZ + 12.8], target: [midX - 1.6, 0.5, midZ] },
      { position: [-1.8, 14.8, 20.8], target: [-1.2, 0.25, 0.3] },
    ];
  }, [geoModels, isCompact]);

  // Overlay simulasi ilustratif untuk Beat 2 di Beranda
  const homeSimulationVisual = useMemo<SimulationVisual3D | null>(() => {
    if (!isHomeRoute || homeBeat !== 2 || !geoModels) return null;
    const targetGeo = geoModels.find((m) => m.provinsiId === '61');
    const originGeo = geoModels.find((m) => m.provinsiId === '35');
    const targetRing = homeData38.find((r) => r.provinsiId === '61');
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
  }, [isHomeRoute, homeBeat, geoModels, homeData38]);

  // Pin status keputusan SDG 16 untuk Beat 3 di Beranda
  const homeDecisionPins = useMemo<DecisionPin3D[]>(() => {
    if (!isHomeRoute || homeBeat !== 3 || !geoModels) return [];
    const pins: DecisionPin3D[] = [];
    for (const ring of homeData38) {
      if (ring.risiko !== 'siaga') continue;
      const geo = geoModels.find((m) => m.provinsiId === ring.provinsiId);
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
  }, [isHomeRoute, homeBeat, geoModels, homeData38]);

  const hideCanvasFor2D = isPetaRoute && Boolean(petaState?.hideCanvasFor2D);
  const shouldRenderCanvas =
    isSceneRoute && webglTersedia && !canvasFailed && !hideCanvasFor2D && !geoError && Boolean(geoModels);

  const contextValue = useMemo<SharedSceneContextValue>(
    () => ({
      geoModels,
      geoLoading,
      geoError,
      webglTersedia,
      canvasFailed,
      sceneReady,
      homeBeat,
      setHomeBeat,
      storyProgressRef,
      touchMoveRef,
      setPetaSceneState: setPetaState,
    }),
    [geoModels, geoLoading, geoError, webglTersedia, canvasFailed, sceneReady, homeBeat],
  );

  const activeData = isPetaRoute ? (petaState?.data ?? homeData38) : homeData38;
  const activeSelectedId = isPetaRoute
    ? (petaState?.selectedId ?? null)
    : homeBeat === 1 || homeBeat === 2
      ? '61'
      : null;

  return (
    <SharedSceneContext.Provider value={contextValue}>
      {/* Satu Kanvas 3D Persisten Bersama antara / dan /peta — nol kedipan saat transisi ke karakter */}
      {shouldRenderCanvas && geoModels && (
        <div
          className="fixed inset-0 z-0 h-[100dvh] w-full overflow-hidden bg-[#65B9E8]"
          aria-label="Panggung peta 3D 38 provinsi Indonesia"
        >
          <CanvasLifecycleNotifier onUnmount={handleCanvasUnmount} />
          <CanvasErrorBoundary onError={handleCanvasError}>
            <NusantaraMapCanvas
              geoModels={geoModels}
              data={activeData}
              selectedId={activeSelectedId}
              nearProvinceId={isPetaRoute ? (petaState?.nearProvinceId ?? null) : null}
              onSelect={isPetaRoute && petaState ? petaState.onSelect : () => {}}
              onNearProvinceChange={
                isPetaRoute && petaState ? petaState.onNearProvinceChange : () => {}
              }
              resetSignal={isPetaRoute ? (petaState?.resetSignal ?? 0) : 0}
              previewOnly={isHomeRoute}
              cameraMode={isPetaRoute ? (petaState?.cameraMode ?? 'third_person') : 'orbit'}
              flyTarget={isPetaRoute ? (petaState?.flyTarget ?? null) : null}
              walkTarget={isPetaRoute ? (petaState?.walkTarget ?? null) : null}
              onReachTarget={isPetaRoute && petaState ? petaState.onReachTarget : () => {}}
              onIslandClickWalk={isPetaRoute ? petaState?.onIslandClickWalk : undefined}
              touchMoveRef={touchMoveRef}
              onRenderStats={isPetaRoute ? petaState?.onRenderStats : undefined}
              onIntroComplete={isPetaRoute ? petaState?.onIntroComplete : undefined}
              onSceneReady={handleSceneReady}
              simulationVisual={
                isPetaRoute ? (petaState?.simulationVisual ?? null) : homeSimulationVisual
              }
              decisionPins={isPetaRoute ? (petaState?.decisionPins ?? []) : homeDecisionPins}
              storyWaypoints={isHomeRoute ? storyWaypoints : undefined}
              storyProgressRef={storyProgressRef}
              sharedLookAtRef={sharedLookAtRef}
              smoothStoryEntry={returningFromPeta}
            />
          </CanvasErrorBoundary>
        </div>
      )}

      {children}
    </SharedSceneContext.Provider>
  );
}
