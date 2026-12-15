'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { RingkasanProvinsi, Risiko } from '@/lib/types';
import { formatRupiah, LABEL_RISIKO } from '@/lib/format';
import { ExplorerCharacter } from '@/components/scene/ExplorerCharacter';
import { MODEL_MANIFEST } from '@/components/scene/models/modelManifest';

if (MODEL_MANIFEST.karakter.tersedia) {
  useGLTF.preload(MODEL_MANIFEST.karakter.path);
}
if (MODEL_MANIFEST.kapal.tersedia) {
  useGLTF.preload(MODEL_MANIFEST.kapal.path);
}
import {
  InstancedArchipelagoProps,
  type PropPlacement,
} from '@/components/scene/InstancedArchipelagoProps';
import { WorldBackdropMesh } from '@/components/scene/WorldBackdropMesh';
import { useWorldBackdrop } from '@/components/scene/geo/useWorldBackdrop';
import {
  DecisionStatusMarkers3D,
  SimulationOverlay3D,
  type DecisionPin3D,
  type SimulationVisual3D,
} from '@/components/scene/SimulationOverlay3D';
import type { ProvinceGeoModel } from '@/components/scene/geo/indonesiaGeo';

export type CameraMode = 'third_person' | 'orbit';

export interface StoryCameraWaypoint {
  position: [number, number, number];
  target: [number, number, number];
}

const WARNA_RISIKO: Record<Risiko, string> = {
  siaga: '#FF8A65',
  waspada: '#FFCF56',
  normal: '#8ED081',
  tanpa_data: '#CBD5E1',
};

const OVERVIEW_CAM_POS = new THREE.Vector3(0, 18.8, 24.4);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0.1, 0.5);

export function hitungTinggiProvinsi(ringkasan: RingkasanProvinsi | undefined): number {
  if (!ringkasan || ringkasan.risiko === 'tanpa_data' || ringkasan.selisihMedian30h === null) {
    return 0.15;
  }
  // Tinggi ekstrusi proporsional (0.20..0.78) agar perbedaan risiko jelas tanpa menenggelamkan provinsi kecil seperti DKI Jakarta & DIY
  return Math.max(0.2, Math.min(0.78, 0.22 + Math.max(0, ringkasan.selisihMedian30h) * 0.028));
}

interface ProvinceExtrudeMeshProps {
  geo: ProvinceGeoModel;
  ringkasan: RingkasanProvinsi;
  tinggi: number;
  terpilih: boolean;
  terdekat: boolean;
  hovered: boolean;
  previewOnly: boolean;
  htmlPortalRef?: React.RefObject<HTMLElement | null>;
  onHover: (id: string | null) => void;
  onSelect: (id: string, centroid: [number, number]) => void;
}

function ProvinceExtrudeMesh({
  geo,
  ringkasan,
  tinggi,
  terpilih,
  terdekat,
  hovered,
  previewOnly,
  htmlPortalRef,
  onHover,
  onSelect,
}: ProvinceExtrudeMeshProps) {
  const { invalidate } = useThree();
  const groupScaleRef = useRef<THREE.Group | null>(null);
  const matRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const currentScaleY = useRef<number>(tinggi);
  const targetColorObj = useMemo(() => new THREE.Color(), []);
  const reducedMotionRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }, []);

  // Bangun geometri ekstrusi unit-height (depth = 1) + garis tepi tegas antar provinsi SEKALI saja
  const { geometry, edgesGeometry } = useMemo(() => {
    const geom = new THREE.ExtrudeGeometry(geo.shapes, {
      depth: 1,
      bevelEnabled: false,
      curveSegments: 2,
      steps: 1,
    });
    geom.rotateX(-Math.PI / 2);
    const edges = new THREE.EdgesGeometry(geom, 38);
    return { geometry: geom, edgesGeometry: edges };
  }, [geo.shapes]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      edgesGeometry.dispose();
    };
  }, [geometry, edgesGeometry]);

  const warnaBase = WARNA_RISIKO[ringkasan.risiko];
  const colorHex =
    terpilih && ringkasan.risiko === 'normal'
      ? '#42B883'
      : terpilih && ringkasan.risiko === 'tanpa_data'
        ? '#94A3B8'
        : warnaBase;

  useEffect(() => {
    invalidate();
  }, [tinggi, colorHex, invalidate]);

  useFrame((_, rawDelta) => {
    if (!groupScaleRef.current || !matRef.current) return;
    const step = reducedMotionRef.current ? 1 : Math.min(1, Math.min(rawDelta, 0.05) * 9);

    let needsMore = false;
    if (Math.abs(currentScaleY.current - tinggi) > 0.002) {
      currentScaleY.current = THREE.MathUtils.lerp(currentScaleY.current, tinggi, step);
      groupScaleRef.current.scale.y = currentScaleY.current;
      needsMore = true;
    } else if (groupScaleRef.current.scale.y !== tinggi) {
      currentScaleY.current = tinggi;
      groupScaleRef.current.scale.y = tinggi;
    }

    targetColorObj.set(colorHex);
    const dr = Math.abs(matRef.current.color.r - targetColorObj.r);
    const dg = Math.abs(matRef.current.color.g - targetColorObj.g);
    const db = Math.abs(matRef.current.color.b - targetColorObj.b);
    if (dr + dg + db > 0.01) {
      matRef.current.color.lerp(targetColorObj, step);
      needsMore = true;
    }

    if (needsMore) {
      invalidate();
    }
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (previewOnly) return;
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    onHover(geo.provinsiId);
  };

  const handlePointerOut = () => {
    if (previewOnly) return;
    document.body.style.cursor = 'auto';
    onHover(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (previewOnly) return;
    e.stopPropagation();
    onSelect(geo.provinsiId, geo.centroid);
  };

  const isMicroProvince = geo.totalArea < 0.45;

  return (
    <group>
      <group ref={groupScaleRef} position={[0, 0.05, 0]} scale={[1, tinggi, 1]}>
        <mesh
          geometry={geometry}
          castShadow
          receiveShadow
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
          onClick={handleClick}
        >
          <meshStandardMaterial
            ref={matRef}
            color={colorHex}
            emissive={terpilih || hovered || terdekat ? '#FFCF56' : '#000000'}
            emissiveIntensity={terpilih ? 0.25 : terdekat ? 0.2 : hovered ? 0.14 : 0}
            roughness={0.68}
            metalness={0.04}
          />
        </mesh>
        {/* Garis batas tegas antar provinsi agar batas DKI Jakarta, DIY, Banten, dan Jabar selalu jelas */}
        <lineSegments geometry={edgesGeometry}>
          <lineBasicMaterial
            color={terpilih || terdekat ? '#285943' : '#1E4635'}
            transparent
            opacity={terpilih || terdekat ? 0.72 : 0.34}
          />
        </lineSegments>
      </group>

      {/* Cincin sorot ringan khusus provinsi sangat kecil (mis. DKI Jakarta & DIY) agar mudah terlihat */}
      {isMicroProvince && !previewOnly && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[geo.centroid[0], 0.07 + tinggi, geo.centroid[1]]}
          onClick={handleClick}
        >
          <ringGeometry args={[0.14, 0.2, 20]} />
          <meshBasicMaterial
            color={terpilih || terdekat ? '#FFCF56' : '#FFFFFF'}
            transparent
            opacity={terpilih || terdekat ? 0.95 : 0.78}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {!previewOnly && hovered && (
        <Html
          position={[geo.centroid[0], tinggi + 0.38, geo.centroid[1]]}
          center
          portal={htmlPortalRef as React.RefObject<HTMLElement> | undefined}
          zIndexRange={[15, 0]}
        >
          <div className="pointer-events-none whitespace-nowrap rounded-xl border-2 border-[#42B883] bg-white px-2.5 py-1 text-[11px] text-[#285943] shadow-md">
            <div className="font-extrabold">{ringkasan.nama}</div>
            <div className="text-[10px] font-semibold text-[#527C63]">
              {ringkasan.harga !== null
                ? `${formatRupiah(ringkasan.harga)} · ${LABEL_RISIKO[ringkasan.risiko]}`
                : 'Data tidak tersedia'}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

function MergedSandShore({ models }: { models: ProvinceGeoModel[] }) {
  const mergedGeometry = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (const m of models) {
      const g = new THREE.ExtrudeGeometry(m.shapes, {
        depth: 0.05,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.06,
        bevelSegments: 1,
        curveSegments: 2,
        steps: 1,
      });
      g.rotateX(-Math.PI / 2);
      parts.push(g);
    }
    const merged = mergeGeometries(parts, false);
    for (const p of parts) {
      p.dispose();
    }
    return merged;
  }, [models]);

  useEffect(() => {
    return () => {
      mergedGeometry?.dispose();
    };
  }, [mergedGeometry]);

  if (!mergedGeometry) return null;

  return (
    <mesh geometry={mergedGeometry} position={[0, -0.005, 0]} receiveShadow>
      <meshStandardMaterial color="#F9E5A0" roughness={0.92} />
    </mesh>
  );
}

function OrbitFlyToController({
  controlsRef,
  flyTarget,
  resetSignal,
  active,
}: {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  flyTarget: [number, number] | null;
  resetSignal: number;
  active: boolean;
}) {
  const { camera, invalidate } = useThree();
  const desiredCamPos = useRef<THREE.Vector3>(OVERVIEW_CAM_POS.clone());
  const desiredTarget = useRef<THREE.Vector3>(OVERVIEW_TARGET.clone());
  const flyingRef = useRef<boolean>(false);
  const reducedMotionRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    if (flyTarget) {
      desiredTarget.current.set(flyTarget[0], 0.25, flyTarget[1]);
      desiredCamPos.current.set(flyTarget[0], 6.4, flyTarget[1] + 7.4);
      flyingRef.current = true;
      invalidate();
    }
  }, [flyTarget, active, invalidate]);

  useEffect(() => {
    if (!active) return;
    if (resetSignal > 0) {
      desiredTarget.current.copy(OVERVIEW_TARGET);
      desiredCamPos.current.copy(OVERVIEW_CAM_POS);
      flyingRef.current = true;
      invalidate();
    }
  }, [resetSignal, active, invalidate]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !active) return;
    const cancelFly = () => {
      flyingRef.current = false;
    };
    controls.addEventListener('start', cancelFly);
    return () => {
      controls.removeEventListener('start', cancelFly);
    };
  }, [controlsRef, active]);

  useFrame((_, rawDelta) => {
    if (!active || !flyingRef.current || !controlsRef.current) return;
    const step = reducedMotionRef.current ? 1 : Math.min(1, Math.min(rawDelta, 0.05) * 6);

    camera.position.lerp(desiredCamPos.current, step);
    controlsRef.current.target.lerp(desiredTarget.current, step);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredCamPos.current) < 0.04 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.04
    ) {
      camera.position.copy(desiredCamPos.current);
      controlsRef.current.target.copy(desiredTarget.current);
      controlsRef.current.update();
      flyingRef.current = false;
    } else {
      invalidate();
    }
  });

  return null;
}

function StoryCameraController({
  waypoints,
  progressRef,
  sharedLookAtRef,
  smoothEntry,
}: {
  waypoints: StoryCameraWaypoint[];
  progressRef: React.MutableRefObject<number>;
  sharedLookAtRef?: React.MutableRefObject<THREE.Vector3>;
  smoothEntry?: boolean;
}) {
  const { invalidate } = useThree();
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);
  const currentTarget = useRef<THREE.Vector3>(OVERVIEW_TARGET.clone());
  const initializedRef = useRef<boolean>(false);
  const reducedMotionRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const triggerRender = () => invalidate();
    window.addEventListener('scroll', triggerRender, { passive: true });
    window.addEventListener('resize', triggerRender, { passive: true });
    invalidate();

    return () => {
      window.removeEventListener('scroll', triggerRender);
      window.removeEventListener('resize', triggerRender);
    };
  }, [invalidate, waypoints]);

  useFrame((state, rawDelta) => {
    if (waypoints.length === 0) return;

    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
    const maxIdx = waypoints.length - 1;
    const scaled = p * maxIdx;
    const idxA = Math.min(maxIdx, Math.floor(scaled));
    const idxB = Math.min(maxIdx, idxA + 1);
    const localT = scaled - idxA;
    // Smoothstep untuk transisi kamera antar babak yang lembut
    const smoothT = localT * localT * (3 - 2 * localT);

    const wpA = waypoints[idxA]!;
    const wpB = waypoints[idxB]!;

    desiredPos.set(
      THREE.MathUtils.lerp(wpA.position[0], wpB.position[0], smoothT),
      THREE.MathUtils.lerp(wpA.position[1], wpB.position[1], smoothT),
      THREE.MathUtils.lerp(wpA.position[2], wpB.position[2], smoothT),
    );
    desiredTarget.set(
      THREE.MathUtils.lerp(wpA.target[0], wpB.target[0], smoothT),
      THREE.MathUtils.lerp(wpA.target[1], wpB.target[1], smoothT),
      THREE.MathUtils.lerp(wpA.target[2], wpB.target[2], smoothT),
    );

    const cam = state.camera;
    if (!initializedRef.current) {
      initializedRef.current = true;
      if (smoothEntry && sharedLookAtRef && !reducedMotionRef.current) {
        // Kembali dari /peta ke Beranda: terbang naik mulus dari posisi terakhir
        currentTarget.current.copy(sharedLookAtRef.current);
        state.invalidate();
      } else {
        cam.position.copy(desiredPos);
        currentTarget.current.copy(desiredTarget);
      }
    } else if (reducedMotionRef.current) {
      cam.position.copy(desiredPos);
      currentTarget.current.copy(desiredTarget);
    } else {
      const step = Math.min(1, Math.min(rawDelta, 0.05) * 6.5);
      cam.position.lerp(desiredPos, step);
      currentTarget.current.lerp(desiredTarget, step);

      if (
        cam.position.distanceTo(desiredPos) > 0.015 ||
        currentTarget.current.distanceTo(desiredTarget) > 0.015
      ) {
        state.invalidate();
      }
    }

    cam.lookAt(currentTarget.current);
    sharedLookAtRef?.current.copy(currentTarget.current);
  });

  return null;
}

function DrawCallProbe({
  onStats,
  onSceneReady,
}: {
  onStats?: (calls: number) => void;
  onSceneReady?: () => void;
}) {
  const { gl } = useThree();
  const lastReported = useRef<number>(-1);
  const readyNotified = useRef<boolean>(false);
  const frameCount = useRef<number>(0);

  useFrame(() => {
    frameCount.current += 1;
    if (!readyNotified.current && frameCount.current >= 2) {
      readyNotified.current = true;
      onSceneReady?.();
    }
    if (!onStats) return;
    const calls = gl.info.render.calls;
    if (calls !== lastReported.current) {
      lastReported.current = calls;
      onStats(calls);
    }
  });

  return null;
}

interface NusantaraMapCanvasProps {
  geoModels: ProvinceGeoModel[];
  data: RingkasanProvinsi[];
  selectedId: string | null;
  nearProvinceId?: string | null;
  onSelect: (provinsiId: string) => void;
  onNearProvinceChange?: (provinsiId: string | null) => void;
  resetSignal: number;
  previewOnly?: boolean;
  cameraMode?: CameraMode;
  flyTarget?: [number, number] | null;
  walkTarget?: [number, number] | null;
  onReachTarget?: () => void;
  onIslandClickWalk?: (provinsiId: string, centroid: [number, number]) => void;
  touchMoveRef?: React.MutableRefObject<{ x: number; z: number }>;
  onRenderStats?: (drawCalls: number) => void;
  onIntroComplete?: () => void;
  onSceneReady?: () => void;
  simulationVisual?: SimulationVisual3D | null;
  decisionPins?: DecisionPin3D[];
  storyWaypoints?: StoryCameraWaypoint[];
  storyProgressRef?: React.MutableRefObject<number>;
  sharedLookAtRef?: React.MutableRefObject<THREE.Vector3>;
  smoothStoryEntry?: boolean;
  htmlPortalRef?: React.RefObject<HTMLElement | null>;
}

const DEFAULT_TOUCH_REF = { current: { x: 0, z: 0 } };
const DEFAULT_STORY_PROGRESS_REF = { current: 0 };

export default function NusantaraMapCanvas({
  geoModels,
  data,
  selectedId,
  nearProvinceId = null,
  onSelect,
  onNearProvinceChange = () => {},
  resetSignal,
  previewOnly = false,
  cameraMode = 'orbit',
  flyTarget = null,
  walkTarget = null,
  onReachTarget = () => {},
  onIslandClickWalk,
  touchMoveRef = DEFAULT_TOUCH_REF,
  onRenderStats,
  onIntroComplete,
  onSceneReady,
  simulationVisual = null,
  decisionPins = [],
  storyWaypoints,
  storyProgressRef = DEFAULT_STORY_PROGRESS_REF,
  sharedLookAtRef,
  smoothStoryEntry = false,
  htmlPortalRef,
}: NusantaraMapCanvasProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const worldBackdrop = useWorldBackdrop();

  const dataMap = useMemo(() => {
    const map = new Map<string, RingkasanProvinsi>();
    for (const item of data) {
      map.set(item.provinsiId, item);
    }
    return map;
  }, [data]);

  const { heightsMap, treePlacements, warehousePlacements, lighthousePlacements } = useMemo(() => {
    const hMap = new Map<string, number>();
    const trees: PropPlacement[] = [];
    const warehouses: PropPlacement[] = [];
    const lighthouses: PropPlacement[] = [];

    for (const geo of geoModels) {
      const ring = dataMap.get(geo.provinsiId);
      const h = hitungTinggiProvinsi(ring);
      hMap.set(geo.provinsiId, h);
      const yTop = 0.05 + h + 0.02;

      const anchor = geo.propPositions[0] ?? geo.centroid;
      // Bebaskan provinsi berluas kecil (DKI Jakarta, DIY, Bali, Kep. Riau, Bangka Belitung, Gorontalo) dari pohon & gudang besar agar daratannya 100% terlihat
      const cukupLuasUntukProp = geo.totalArea >= 0.85;
      if (cukupLuasUntukProp) {
        trees.push({ x: anchor[0] - 0.24, y: yTop, z: anchor[1] + 0.14, scale: 0.96 });
        if (geo.propPositions[1]) {
          trees.push({
            x: geo.propPositions[1][0] + 0.18,
            y: yTop,
            z: geo.propPositions[1][1] - 0.14,
            scale: 0.88,
          });
        }

        if (ring && ring.risiko !== 'tanpa_data') {
          warehouses.push({ x: anchor[0] + 0.24, y: yTop, z: anchor[1] - 0.1, scale: 0.98 });
        }
      }
      if (ring?.risiko === 'siaga') {
        lighthouses.push({
          x: geo.centroid[0],
          y: yTop,
          z: geo.centroid[1],
          scale: cukupLuasUntukProp ? 1.05 : 0.72,
        });
      }
    }

    return {
      heightsMap: hMap,
      treePlacements: trees,
      warehousePlacements: warehouses,
      lighthousePlacements: lighthouses,
    };
  }, [geoModels, dataMap]);

  const isThirdPerson = !previewOnly && cameraMode === 'third_person';
  const isStoryMode = Boolean(previewOnly && storyWaypoints && storyWaypoints.length > 0);
  const needsContinuousFrame = isThirdPerson || Boolean(simulationVisual?.originCentroid);

  const handleProvinceSelect = (provinsiId: string, centroid: [number, number]) => {
    if (isThirdPerson && onIslandClickWalk) {
      onIslandClickWalk(provinsiId, centroid);
    } else {
      onSelect(provinsiId);
    }
  };

  return (
    <Canvas
      shadows
      frameloop={needsContinuousFrame ? 'always' : 'demand'}
      dpr={[1, 1.5]}
      camera={{
        position: previewOnly ? [-1.2, 17.6, 23.2] : [0, 18.8, 24.4],
        fov: previewOnly ? 40 : 44,
        near: 0.1,
        far: 420,
      }}
      gl={{ antialias: true, powerPreference: 'default' }}
      className="h-full w-full"
    >
      <color attach="background" args={['#65B9E8']} />
      <fog attach="fog" args={['#8FD3F4', 48, 210]} />

      <DrawCallProbe onStats={onRenderStats} onSceneReady={onSceneReady} />

      <hemisphereLight args={['#FFFFFF', '#8ED081', 0.88]} />
      <directionalLight
        position={[18, 28, 18]}
        intensity={1.25}
        color="#FFFDF5"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      {/* Lautan biru tropis global */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-80, -0.05, 0]} receiveShadow>
        <planeGeometry args={[720, 400]} />
        <meshStandardMaterial color="#4FAEE3" roughness={0.78} metalness={0.05} />
      </mesh>

      {/* Latar belakang daratan dunia (non-interaktif, 1 draw call) */}
      <WorldBackdropMesh shapes={worldBackdrop?.shapes ?? null} />

      {/* Pantai pasir gabungan 38 provinsi (1 draw call) */}
      <MergedSandShore models={geoModels} />

      {/* 38 Provinsi Indonesia hasil ekstrusi GeoJSON */}
      {geoModels.map((geo) => {
        const ringkasan = dataMap.get(geo.provinsiId);
        if (!ringkasan) return null;
        return (
          <ProvinceExtrudeMesh
            key={geo.provinsiId}
            geo={geo}
            ringkasan={ringkasan}
            tinggi={heightsMap.get(geo.provinsiId) ?? 0.16}
            terpilih={selectedId === geo.provinsiId}
            terdekat={isThirdPerson && nearProvinceId === geo.provinsiId}
            hovered={hoveredId === geo.provinsiId}
            previewOnly={previewOnly}
            htmlPortalRef={htmlPortalRef}
            onHover={setHoveredId}
            onSelect={handleProvinceSelect}
          />
        );
      })}

      {/* Prop tropis instanced (pohon, gudang, mercusuar siaga) */}
      <InstancedArchipelagoProps
        treePlacements={treePlacements}
        warehousePlacements={warehousePlacements}
        lighthousePlacements={lighthousePlacements}
      />

      {/* Visualisasi Simulasi Tingkat 2 & 3: Pilar, Rute FDP, Truk/Kapal, Gudang & Pasar */}
      {simulationVisual && (
        <SimulationOverlay3D
          visual={simulationVisual}
          hideHtmlLabels={previewOnly}
          htmlPortalRef={htmlPortalRef}
        />
      )}

      {/* Penanda Status Keputusan (Belum ditindaklanjuti / Ditinjau) pada Provinsi Siaga — kapsul teks hanya muncul saat hover/aktif agar tidak menumpuk */}
      {!simulationVisual && decisionPins.length > 0 && (
        <DecisionStatusMarkers3D
          pins={decisionPins}
          onSelectProvince={onSelect}
          activeProvinceId={hoveredId ?? nearProvinceId ?? selectedId}
          hideHtmlLabels={previewOnly}
          htmlPortalRef={htmlPortalRef}
        />
      )}

      {/* Karakter Penjelajah 3rd-POV */}
      <ExplorerCharacter
        provinces={geoModels}
        blockedRings={worldBackdrop?.blockedRings ?? []}
        heightsMap={heightsMap}
        active={isThirdPerson}
        walkTarget={walkTarget}
        touchMoveRef={touchMoveRef}
        onReachTarget={onReachTarget}
        onNearProvinceChange={onNearProvinceChange}
        onInspectProvince={onSelect}
        onIntroComplete={onIntroComplete}
        sharedLookAtRef={sharedLookAtRef}
      />

      {isStoryMode && storyWaypoints ? (
        <StoryCameraController
          waypoints={storyWaypoints}
          progressRef={storyProgressRef}
          sharedLookAtRef={sharedLookAtRef}
          smoothEntry={smoothStoryEntry}
        />
      ) : (
        !isThirdPerson && (
          <>
            <OrbitFlyToController
              controlsRef={controlsRef}
              flyTarget={flyTarget}
              resetSignal={resetSignal}
              active={!previewOnly}
            />
            <OrbitControls
              ref={controlsRef}
              enableDamping={false}
              enableZoom={!previewOnly}
              enablePan={!previewOnly}
              maxPolarAngle={Math.PI / 2.2}
              minPolarAngle={Math.PI / 6}
              minDistance={4.2}
              maxDistance={88}
              target={[0, 0.1, 0.5]}
            />
          </>
        )
      )}
    </Canvas>
  );
}
