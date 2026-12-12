'use client';

import {
  Component,
  type ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { MODEL_MANIFEST } from '@/components/scene/models/modelManifest';
import {
  findProvinceAtPoint,
  pointInRing,
  type ProvinceGeoModel,
  type Ring2D,
} from '@/components/scene/geo/indonesiaGeo';

interface ExplorerCharacterProps {
  provinces: ProvinceGeoModel[];
  blockedRings: Ring2D[];
  heightsMap: Map<string, number>;
  active: boolean;
  walkTarget: [number, number] | null;
  touchMoveRef: React.MutableRefObject<{ x: number; z: number }>;
  onReachTarget: () => void;
  onNearProvinceChange: (provinsiId: string | null) => void;
  onInspectProvince: (provinsiId: string) => void;
  onIntroComplete?: () => void;
  sharedLookAtRef?: React.MutableRefObject<THREE.Vector3>;
}

const BATAS_MIN_X = -21.0;
const BATAS_MAX_X = 21.2;
const BATAS_MIN_Z = -8.2;
const BATAS_MAX_Z = 8.4;
const INITIAL_POS: [number, number, number] = [-9.2, 0.6, 3.6];
const INTRO_START_CAM: [number, number, number] = [0, 18.8, 24.4];
const INTRO_START_LOOK: [number, number, number] = [0, 0.1, 0.5];

function isBlockedByForeignLand(
  x: number,
  z: number,
  provinces: ProvinceGeoModel[],
  blockedRings: Ring2D[],
  hullMargin: number,
): boolean {
  // Jika titik berada di dalam salah satu dari 38 provinsi Indonesia, selalu diizinkan
  if (findProvinceAtPoint(x, z, provinces) !== null) {
    return false;
  }
  if (blockedRings.length === 0) return false;

  // Periksa titik pusat + 8 titik tepi lambung agar haluan kapal tidak menyerempet negara lain
  const diag = hullMargin * 0.72;
  const probes: [number, number][] = [
    [x, z],
    [x + hullMargin, z],
    [x - hullMargin, z],
    [x, z + hullMargin],
    [x, z - hullMargin],
    [x + diag, z + diag],
    [x - diag, z + diag],
    [x + diag, z - diag],
    [x - diag, z - diag],
  ];

  for (const [px, pz] of probes) {
    for (const ring of blockedRings) {
      if (pointInRing(px, pz, ring)) {
        return true;
      }
    }
  }
  return false;
}

interface GlbErrorState {
  hasError: boolean;
}

class GlbErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  GlbErrorState
> {
  override state: GlbErrorState = { hasError: false };

  static getDerivedStateFromError(): GlbErrorState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function ExplorerBoatFallback() {
  return (
    <group position={[0, 0.02, 0]}>
      <mesh position={[0, 0.05, 0]} castShadow>
        <boxGeometry args={[0.38, 0.1, 0.64]} />
        <meshStandardMaterial color="#C68E53" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.11, 0]}>
        <boxGeometry args={[0.31, 0.035, 0.54]} />
        <meshStandardMaterial color="#F9E5A0" roughness={0.85} />
      </mesh>
      <mesh position={[0.13, 0.25, -0.22]}>
        <cylinderGeometry args={[0.012, 0.012, 0.28, 6]} />
        <meshStandardMaterial color="#285943" />
      </mesh>
      <mesh position={[0.13, 0.35, -0.15]}>
        <boxGeometry args={[0.018, 0.08, 0.13]} />
        <meshStandardMaterial color="#FFCF56" />
      </mesh>
    </group>
  );
}

function ProceduralExplorerMesh({
  leftLegRef,
  rightLegRef,
  leftArmRef,
  rightArmRef,
}: {
  leftLegRef: React.MutableRefObject<THREE.Object3D | null>;
  rightLegRef: React.MutableRefObject<THREE.Object3D | null>;
  leftArmRef: React.MutableRefObject<THREE.Object3D | null>;
  rightArmRef: React.MutableRefObject<THREE.Object3D | null>;
}) {
  return (
    <group scale={0.82}>
      <mesh ref={leftLegRef} position={[-0.08, 0.13, 0]} castShadow>
        <boxGeometry args={[0.1, 0.24, 0.11]} />
        <meshStandardMaterial color="#285943" roughness={0.8} />
      </mesh>
      <mesh ref={rightLegRef} position={[0.08, 0.13, 0]} castShadow>
        <boxGeometry args={[0.1, 0.24, 0.11]} />
        <meshStandardMaterial color="#285943" roughness={0.8} />
      </mesh>

      <mesh position={[0, 0.38, 0]} castShadow>
        <boxGeometry args={[0.28, 0.28, 0.18]} />
        <meshStandardMaterial color="#42B883" roughness={0.7} />
      </mesh>

      <mesh position={[0, 0.39, -0.13]} castShadow>
        <boxGeometry args={[0.2, 0.22, 0.1]} />
        <meshStandardMaterial color="#FFCF56" roughness={0.75} />
      </mesh>

      <mesh ref={leftArmRef} position={[-0.19, 0.38, 0]} castShadow>
        <boxGeometry args={[0.08, 0.22, 0.09]} />
        <meshStandardMaterial color="#FDE0C2" roughness={0.75} />
      </mesh>
      <mesh ref={rightArmRef} position={[0.19, 0.38, 0]} castShadow>
        <boxGeometry args={[0.08, 0.22, 0.09]} />
        <meshStandardMaterial color="#FDE0C2" roughness={0.75} />
      </mesh>

      <mesh position={[0, 0.64, 0]} castShadow>
        <sphereGeometry args={[0.17, 12, 10]} />
        <meshStandardMaterial color="#FDE0C2" roughness={0.7} />
      </mesh>

      <mesh position={[0, 0.76, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.28, 0.04, 14]} />
        <meshStandardMaterial color="#FFCF56" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.84, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.16, 0.14, 12]} />
        <meshStandardMaterial color="#42B883" roughness={0.7} />
      </mesh>
    </group>
  );
}

function GlbExplorerMesh({
  path,
  scale,
  leftLegRef,
  rightLegRef,
  leftArmRef,
  rightArmRef,
}: {
  path: string;
  scale: number;
  leftLegRef: React.MutableRefObject<THREE.Object3D | null>;
  rightLegRef: React.MutableRefObject<THREE.Object3D | null>;
  leftArmRef: React.MutableRefObject<THREE.Object3D | null>;
  rightArmRef: React.MutableRefObject<THREE.Object3D | null>;
}) {
  const gltf = useGLTF(path);

  const cloned = useMemo(() => {
    const root = gltf.scene.clone(true);
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return root;
  }, [gltf.scene]);

  useEffect(() => {
    leftLegRef.current = cloned.getObjectByName('kaki_kiri') ?? null;
    rightLegRef.current = cloned.getObjectByName('kaki_kanan') ?? null;
    leftArmRef.current = cloned.getObjectByName('lengan_kiri') ?? null;
    rightArmRef.current = cloned.getObjectByName('lengan_kanan') ?? null;

    return () => {
      leftLegRef.current = null;
      rightLegRef.current = null;
      leftArmRef.current = null;
      rightArmRef.current = null;
    };
  }, [cloned, leftLegRef, rightLegRef, leftArmRef, rightArmRef]);

  return (
    <group scale={scale}>
      <primitive object={cloned} />
    </group>
  );
}

function GlbKapalAvatar({
  path,
  scale,
  shipGroupRef,
  flagRef,
  passenger,
}: {
  path: string;
  scale: number;
  shipGroupRef: React.MutableRefObject<THREE.Group | null>;
  flagRef: React.MutableRefObject<THREE.Object3D | null>;
  passenger?: ReactNode;
}) {
  const gltf = useGLTF(path);

  const cloned = useMemo(() => {
    const root = gltf.scene.clone(true);
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return root;
  }, [gltf.scene]);

  useEffect(() => {
    flagRef.current = cloned.getObjectByName('bendera') ?? null;
    return () => {
      flagRef.current = null;
    };
  }, [cloned, flagRef]);

  return (
    <group ref={shipGroupRef} position={[0, 0.04, 0]} scale={scale}>
      <primitive object={cloned} />
      {/* Karakter berdiri di atas dek kayu depan kapal (Y=0.66, Z=+1.55) */}
      {passenger && <group position={[0, 0.66, 1.55]}>{passenger}</group>}
    </group>
  );
}

export function ExplorerCharacter({
  provinces,
  blockedRings,
  heightsMap,
  active,
  walkTarget,
  touchMoveRef,
  onReachTarget,
  onNearProvinceChange,
  onInspectProvince,
  onIntroComplete,
  sharedLookAtRef,
}: ExplorerCharacterProps) {
  const { gl } = useThree();
  const rootRef = useRef<THREE.Group | null>(null);
  const leftLegRef = useRef<THREE.Object3D | null>(null);
  const rightLegRef = useRef<THREE.Object3D | null>(null);
  const leftArmRef = useRef<THREE.Object3D | null>(null);
  const rightArmRef = useRef<THREE.Object3D | null>(null);
  const shipGroupRef = useRef<THREE.Group | null>(null);
  const flagRef = useRef<THREE.Object3D | null>(null);

  const startCoord = useMemo<[number, number]>(() => {
    const jabar = provinces.find((p) => p.provinsiId === '32');
    return jabar ? jabar.centroid : [INITIAL_POS[0], INITIAL_POS[2]];
  }, [provinces]);

  const keysRef = useRef<Set<string>>(new Set());
  const posRef = useRef<THREE.Vector3>(new THREE.Vector3(...INITIAL_POS));
  const initializedRef = useRef<boolean>(false);
  const introProgressRef = useRef<number>(0);
  const introDoneNotifiedRef = useRef<boolean>(false);
  const diveCapturedRef = useRef<boolean>(false);
  const diveStartCamRef = useRef<THREE.Vector3>(new THREE.Vector3(...INTRO_START_CAM));
  const diveStartLookRef = useRef<THREE.Vector3>(new THREE.Vector3(...INTRO_START_LOOK));
  const rotYRef = useRef<number>(Math.PI);
  const walkPhaseRef = useRef<number>(0);
  const wavePhaseRef = useRef<number>(0);
  const followDistRef = useRef<number>(3.8);
  const camYawRef = useRef<number>(0);
  const camPitchRef = useRef<number>(0.62);
  const draggingCamRef = useRef<{
    active: boolean;
    pointerId: number | null;
    lastX: number;
    lastY: number;
  }>({ active: false, pointerId: null, lastX: 0, lastY: 0 });
  const lastNearIdRef = useRef<string | null>(null);
  const [inBoat, setInBoat] = useState<boolean>(false);
  const inBoatRef = useRef<boolean>(false);

  const reducedMotionRef = useRef<boolean>(false);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }, []);

  useEffect(() => {
    if (!initializedRef.current && provinces.length > 0) {
      initializedRef.current = true;
      posRef.current.set(startCoord[0], 0.5, startCoord[1]);
    }
  }, [provinces.length, startCoord]);

  useEffect(() => {
    if (active) {
      // Setiap masuk ke mode 3rd-POV (misalnya dari Beranda), mulai tukikan kamera dari posisi saat ini
      introProgressRef.current = 0;
      introDoneNotifiedRef.current = false;
      diveCapturedRef.current = false;
      return;
    }
    keysRef.current.clear();
  }, [active]);

  useEffect(() => {
    if (!active) {
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (
        key === 'w' ||
        key === 'a' ||
        key === 's' ||
        key === 'd' ||
        key === 'q' ||
        key === 'r' ||
        key === 'arrowup' ||
        key === 'arrowdown' ||
        key === 'arrowleft' ||
        key === 'arrowright' ||
        key === 'shift'
      ) {
        keysRef.current.add(key);
      }

      if (key === 'c') {
        camYawRef.current = 0;
        camPitchRef.current = 0.62;
      }

      if ((key === 'e' || key === 'enter') && lastNearIdRef.current) {
        onInspectProvince(lastNearIdRef.current);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const handleWheel = (e: WheelEvent) => {
      if (!active) return;
      followDistRef.current = THREE.MathUtils.clamp(
        followDistRef.current + e.deltaY * 0.004,
        2.4,
        14.0,
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!active) return;
      // Izinkan drag kiri atau kanan di kanvas untuk memutar sudut kamera 3rd-POV
      if (e.button !== 0 && e.button !== 2) return;
      draggingCamRef.current = {
        active: true,
        pointerId: e.pointerId,
        lastX: e.clientX,
        lastY: e.clientY,
      };
    };

    const handlePointerMove = (e: PointerEvent) => {
      const drag = draggingCamRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId) return;
      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      if (Math.abs(dx) + Math.abs(dy) < 0.5) return;
      camYawRef.current -= dx * 0.0065;
      camPitchRef.current = THREE.MathUtils.clamp(camPitchRef.current + dy * 0.005, 0.38, 1.2);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (draggingCamRef.current.pointerId === e.pointerId) {
        draggingCamRef.current.active = false;
        draggingCamRef.current.pointerId = null;
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (active) e.preventDefault();
    };

    const domElem = gl.domElement;
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    domElem.addEventListener('wheel', handleWheel, { passive: true });
    domElem.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    domElem.addEventListener('contextmenu', handleContextMenu);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      domElem.removeEventListener('wheel', handleWheel);
      domElem.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      domElem.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [active, gl, onInspectProvince]);

  useFrame((state, rawDelta) => {
    if (!active || !rootRef.current) return;
    const delta = Math.min(rawDelta, 0.05);

    let inputX = touchMoveRef.current.x;
    let inputZ = touchMoveRef.current.z;
    const keys = keysRef.current;

    if (keys.has('q')) camYawRef.current += delta * 1.75;
    if (keys.has('r')) camYawRef.current -= delta * 1.75;

    if (keys.has('a') || keys.has('arrowleft')) inputX -= 1;
    if (keys.has('d') || keys.has('arrowright')) inputX += 1;
    if (keys.has('w') || keys.has('arrowup')) inputZ -= 1;
    if (keys.has('s') || keys.has('arrowdown')) inputZ += 1;

    const manualInput = inputX !== 0 || inputZ !== 0;

    // Arah gerak manual mengikuti sudut pandang kamera 3rd-POV (seperti Roblox / Animal Crossing)
    const yaw = camYawRef.current;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    let moveX = inputX * cosY + inputZ * sinY;
    let moveZ = -inputX * sinY + inputZ * cosY;

    if (!manualInput && walkTarget) {
      const dx = walkTarget[0] - posRef.current.x;
      const dz = walkTarget[1] - posRef.current.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.25) {
        onReachTarget();
      } else {
        moveX = dx / dist;
        moveZ = dz / dist;
      }
    } else if (manualInput && walkTarget) {
      onReachTarget();
    }

    const touchMag = Math.hypot(touchMoveRef.current.x, touchMoveRef.current.z);
    const isUsingTouch = touchMag > 0.01 && keys.size === 0;
    const rawMag = Math.hypot(moveX, moveZ);
    const isMoving = rawMag > 0.01;
    const analogScale = Math.min(1, rawMag);
    const isSprinting =
      keys.has('shift') || (!manualInput && walkTarget !== null);
    // Di mobile (thumbstick), gunakan kurva halus dan kecepatan maks 2.1 agar mudah berhenti di provinsi kecil
    const baseSpeed = isUsingTouch
      ? 2.1 * Math.pow(analogScale, 1.35)
      : (isSprinting ? 5.0 : 3.2) * analogScale;

    if (isMoving) {
      const len = rawMag || 1;
      const nx = moveX / len;
      const nz = moveZ / len;

      const curX = posRef.current.x;
      const curZ = posRef.current.z;
      const nextX = THREE.MathUtils.clamp(
        curX + nx * baseSpeed * delta,
        BATAS_MIN_X,
        BATAS_MAX_X,
      );
      const nextZ = THREE.MathUtils.clamp(
        curZ + nz * baseSpeed * delta,
        BATAS_MIN_Z,
        BATAS_MAX_Z,
      );

      // Cegah menabrak daratan negara lain dengan hull margin kapal & wall-sliding halus
      const margin = inBoatRef.current ? 0.52 : 0.06;
      if (!isBlockedByForeignLand(nextX, nextZ, provinces, blockedRings, margin)) {
        posRef.current.x = nextX;
        posRef.current.z = nextZ;
      } else if (!isBlockedByForeignLand(nextX, curZ, provinces, blockedRings, margin)) {
        posRef.current.x = nextX;
      } else if (!isBlockedByForeignLand(curX, nextZ, provinces, blockedRings, margin)) {
        posRef.current.z = nextZ;
      } else if (!manualInput && walkTarget) {
        onReachTarget();
      }

      const targetAngle = Math.atan2(nx, nz);
      let diff = targetAngle - rotYRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rotYRef.current += diff * Math.min(1, delta * 12);
    }

    const standingProvince = findProvinceAtPoint(
      posRef.current.x,
      posRef.current.z,
      provinces,
    );
    const nowInBoat = standingProvince === null;
    if (nowInBoat !== inBoatRef.current) {
      inBoatRef.current = nowInBoat;
      setInBoat(nowInBoat);
    }

    const standingHeight = standingProvince
      ? (heightsMap.get(standingProvince.provinsiId) ?? 0.22) + 0.09
      : 0.01;

    posRef.current.y = THREE.MathUtils.lerp(
      posRef.current.y,
      standingHeight,
      reducedMotionRef.current ? 1 : Math.min(1, delta * 12),
    );

    if (!reducedMotionRef.current && nowInBoat) {
      wavePhaseRef.current += delta * (isMoving ? 4.5 : 2.2);
      if (shipGroupRef.current) {
        shipGroupRef.current.rotation.z = Math.sin(wavePhaseRef.current) * 0.045;
        shipGroupRef.current.rotation.x = Math.cos(wavePhaseRef.current * 0.8) * 0.03;
      }
      if (flagRef.current) {
        flagRef.current.rotation.y = Math.sin(wavePhaseRef.current * 2.2) * 0.16;
      }
    } else if (!reducedMotionRef.current && isMoving && !nowInBoat) {
      walkPhaseRef.current += delta * (isSprinting ? 14 : isUsingTouch ? 7.5 : 9);
      const swing = Math.sin(walkPhaseRef.current) * 0.55;
      if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.65;
      if (rightArmRef.current) rightArmRef.current.rotation.x = swing * 0.65;
    } else {
      if (leftLegRef.current) leftLegRef.current.rotation.x = 0;
      if (rightLegRef.current) rightLegRef.current.rotation.x = 0;
      if (leftArmRef.current) leftArmRef.current.rotation.x = 0;
      if (rightArmRef.current) rightArmRef.current.rotation.x = 0;
    }

    rootRef.current.position.copy(posRef.current);
    rootRef.current.rotation.y = rotYRef.current;

    const dist = followDistRef.current;
    const pitch = camPitchRef.current;
    const horizDist = Math.cos(pitch) * dist * 1.18;
    const desiredCamX = posRef.current.x + Math.sin(yaw) * horizDist;
    const desiredCamY = posRef.current.y + Math.sin(pitch) * dist * 1.18;
    const desiredCamZ = posRef.current.z + Math.cos(yaw) * horizDist;

    const cam = state.camera;
    if (introProgressRef.current < 1) {
      if (!diveCapturedRef.current) {
        diveCapturedRef.current = true;
        diveStartCamRef.current.copy(cam.position);
        if (sharedLookAtRef) {
          diveStartLookRef.current.copy(sharedLookAtRef.current);
        } else {
          diveStartLookRef.current.set(...INTRO_START_LOOK);
        }
      }

      if (reducedMotionRef.current || manualInput) {
        introProgressRef.current = 1;
      } else {
        introProgressRef.current = Math.min(1, introProgressRef.current + delta / 1.05);
      }

      // Kurva easeInOutCubic agar tukikan dari panorama Beranda ke bahu karakter terasa mulus
      const u = introProgressRef.current;
      const t = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

      cam.position.set(
        THREE.MathUtils.lerp(diveStartCamRef.current.x, desiredCamX, t),
        THREE.MathUtils.lerp(diveStartCamRef.current.y, desiredCamY, t),
        THREE.MathUtils.lerp(diveStartCamRef.current.z, desiredCamZ, t),
      );
      const lookX = THREE.MathUtils.lerp(diveStartLookRef.current.x, posRef.current.x, t);
      const lookY = THREE.MathUtils.lerp(diveStartLookRef.current.y, posRef.current.y + 0.45, t);
      const lookZ = THREE.MathUtils.lerp(diveStartLookRef.current.z, posRef.current.z, t);
      cam.lookAt(lookX, lookY, lookZ);
      sharedLookAtRef?.current.set(lookX, lookY, lookZ);

      if (introProgressRef.current >= 1 && !introDoneNotifiedRef.current) {
        introDoneNotifiedRef.current = true;
        onIntroComplete?.();
      }
    } else {
      const smooth = reducedMotionRef.current ? 1 : Math.min(1, delta * 6.5);
      cam.position.set(
        THREE.MathUtils.lerp(cam.position.x, desiredCamX, smooth),
        THREE.MathUtils.lerp(cam.position.y, desiredCamY, smooth),
        THREE.MathUtils.lerp(cam.position.z, desiredCamZ, smooth),
      );
      cam.lookAt(posRef.current.x, posRef.current.y + 0.45, posRef.current.z);
      sharedLookAtRef?.current.set(posRef.current.x, posRef.current.y + 0.45, posRef.current.z);
    }

    let nearId: string | null = standingProvince?.provinsiId ?? null;
    if (!nearId) {
      let bestDist = 1.9;
      for (const prov of provinces) {
        const d = Math.hypot(
          posRef.current.x - prov.centroid[0],
          posRef.current.z - prov.centroid[1],
        );
        if (d < bestDist) {
          bestDist = d;
          nearId = prov.provinsiId;
        }
      }
    }

    if (nearId !== lastNearIdRef.current) {
      lastNearIdRef.current = nearId;
      onNearProvinceChange(nearId);
    }
  });

  if (!active) return null;

  const karakterSpec = MODEL_MANIFEST.karakter;
  const kapalSpec = MODEL_MANIFEST.kapal;

  const fallbackKarakter = (
    <ProceduralExplorerMesh
      leftLegRef={leftLegRef}
      rightLegRef={rightLegRef}
      leftArmRef={leftArmRef}
      rightArmRef={rightArmRef}
    />
  );

  const passengerNode = karakterSpec.tersedia ? (
    <GlbErrorBoundary fallback={fallbackKarakter}>
      <Suspense fallback={fallbackKarakter}>
        <GlbExplorerMesh
          path={karakterSpec.path}
          scale={0.95}
          leftLegRef={leftLegRef}
          rightLegRef={rightLegRef}
          leftArmRef={leftArmRef}
          rightArmRef={rightArmRef}
        />
      </Suspense>
    </GlbErrorBoundary>
  ) : (
    fallbackKarakter
  );

  return (
    <group ref={rootRef} position={INITIAL_POS}>
      {inBoat ? (
        kapalSpec.tersedia ? (
          <GlbErrorBoundary
            fallback={
              <group>
                <ExplorerBoatFallback />
                <group position={[0, 0.14, 0]}>{fallbackKarakter}</group>
              </group>
            }
          >
            <Suspense fallback={<ExplorerBoatFallback />}>
              <GlbKapalAvatar
                path={kapalSpec.path}
                scale={kapalSpec.scale}
                shipGroupRef={shipGroupRef}
                flagRef={flagRef}
                passenger={passengerNode}
              />
            </Suspense>
          </GlbErrorBoundary>
        ) : (
          <group>
            <ExplorerBoatFallback />
            <group position={[0, 0.14, 0]}>{fallbackKarakter}</group>
          </group>
        )
      ) : karakterSpec.tersedia ? (
        <GlbErrorBoundary fallback={fallbackKarakter}>
          <Suspense fallback={fallbackKarakter}>
            <GlbExplorerMesh
              path={karakterSpec.path}
              scale={karakterSpec.scale}
              leftLegRef={leftLegRef}
              rightLegRef={rightLegRef}
              leftArmRef={leftArmRef}
              rightArmRef={rightArmRef}
            />
          </Suspense>
        </GlbErrorBoundary>
      ) : (
        fallbackKarakter
      )}
    </group>
  );
}
