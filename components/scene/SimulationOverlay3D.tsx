'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { JenisTindakan } from '@/lib/types';

export interface SimulationVisual3D {
  jenis: JenisTindakan;
  targetProvinsiId: string;
  targetNama: string;
  targetCentroid: [number, number];
  beforeHeight: number;
  afterHeight: number;
  perubahanTengahPersen: number;
  originProvinsiId?: string;
  originNama?: string;
  originCentroid?: [number, number];
  jarakKm?: number | null;
}

export interface DecisionPin3D {
  provinsiId: string;
  nama: string;
  centroid: [number, number];
  topY: number;
  statusTindakLanjut: 'belum_ditindaklanjuti' | 'ditinjau' | 'diputuskan' | 'dilaksanakan' | 'dievaluasi';
  umurHari: number;
}

// Pengelompokan pulau besar untuk menentukan moda angkut FDP: satu pulau = Truk, antar pulau = Kapal
function getKelompokPulau(kodeBps: string): string {
  const num = Number(kodeBps);
  if (num >= 11 && num <= 18) return 'sumatera';
  if (num >= 31 && num <= 36) return 'jawa';
  if (num >= 61 && num <= 65) return 'kalimantan';
  if (num >= 71 && num <= 76) return 'sulawesi';
  if (num >= 91 && num <= 96) return 'papua';
  return `pulau-${kodeBps}`;
}

export function isRuteSatuPulau(asalId?: string, tujuanId?: string): boolean {
  if (!asalId || !tujuanId) return false;
  return getKelompokPulau(asalId) === getKelompokPulau(tujuanId);
}

function LowPolyTruck() {
  return (
    <group scale={0.78}>
      {/* Bak kargo kuning-hijau tropis */}
      <mesh position={[0, 0.14, -0.06]} castShadow>
        <boxGeometry args={[0.22, 0.18, 0.34]} />
        <meshStandardMaterial color="#FFCF56" roughness={0.65} />
      </mesh>
      {/* Kabin depan */}
      <mesh position={[0, 0.12, 0.17]} castShadow>
        <boxGeometry args={[0.2, 0.15, 0.14]} />
        <meshStandardMaterial color="#42B883" roughness={0.6} />
      </mesh>
      {/* Kaca kabin */}
      <mesh position={[0, 0.14, 0.245]}>
        <boxGeometry args={[0.16, 0.06, 0.015]} />
        <meshStandardMaterial color="#E1F3FF" roughness={0.3} />
      </mesh>
      {/* 4 Roda */}
      {[
        [-0.11, 0.04, 0.14],
        [0.11, 0.04, 0.14],
        [-0.11, 0.04, -0.14],
        [0.11, 0.04, -0.14],
      ].map(([x, y, z], idx) => (
        <mesh key={idx} position={[x!, y!, z!]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.045, 0.045, 0.04, 8]} />
          <meshStandardMaterial color="#285943" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function LowPolyCargoShip() {
  return (
    <group scale={0.8}>
      {/* Lambung kapal */}
      <mesh position={[0, 0.06, 0]} castShadow>
        <boxGeometry args={[0.24, 0.11, 0.48]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.65} />
      </mesh>
      {/* Garis lambung bawah */}
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[0.25, 0.04, 0.49]} />
        <meshStandardMaterial color="#FF8A65" roughness={0.7} />
      </mesh>
      {/* Kontainer pangan */}
      <mesh position={[0, 0.15, 0.07]} castShadow>
        <boxGeometry args={[0.18, 0.1, 0.2]} />
        <meshStandardMaterial color="#42B883" roughness={0.65} />
      </mesh>
      {/* Anjungan belakang */}
      <mesh position={[0, 0.18, -0.14]} castShadow>
        <boxGeometry args={[0.16, 0.15, 0.12]} />
        <meshStandardMaterial color="#FFCF56" roughness={0.6} />
      </mesh>
    </group>
  );
}

function MovingFdpVehicles({
  curve,
  satuPulau,
}: {
  curve: THREE.QuadraticBezierCurve3;
  satuPulau: boolean;
}) {
  const { invalidate } = useThree();
  const vehicle1Ref = useRef<THREE.Group | null>(null);
  const vehicle2Ref = useRef<THREE.Group | null>(null);
  const phaseRef = useRef<number>(0);
  const reducedMotionRef = useRef<boolean>(false);

  const posTmp = useMemo(() => new THREE.Vector3(), []);
  const lookTmp = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }, []);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (!reducedMotionRef.current) {
      phaseRef.current = (phaseRef.current + delta * 0.22) % 1;
    } else {
      phaseRef.current = 0.35;
    }

    const updateOne = (ref: React.RefObject<THREE.Group | null>, offset: number) => {
      if (!ref.current) return;
      const t = (phaseRef.current + offset) % 1;
      curve.getPointAt(t, posTmp);
      curve.getPointAt(Math.min(0.999, t + 0.015), lookTmp);
      ref.current.position.copy(posTmp);
      ref.current.lookAt(lookTmp);
    };

    updateOne(vehicle1Ref, 0);
    updateOne(vehicle2Ref, 0.5);

    if (!reducedMotionRef.current) {
      invalidate();
    }
  });

  return (
    <group>
      <group ref={vehicle1Ref}>{satuPulau ? <LowPolyTruck /> : <LowPolyCargoShip />}</group>
      <group ref={vehicle2Ref}>{satuPulau ? <LowPolyTruck /> : <LowPolyCargoShip />}</group>
    </group>
  );
}

function OriginWarehouseMarker({
  position,
  label,
  hideHtmlLabels = false,
  htmlPortalRef,
}: {
  position: [number, number, number];
  label: string;
  hideHtmlLabels?: boolean;
  htmlPortalRef?: React.RefObject<HTMLElement | null>;
}) {
  return (
    <group position={position}>
      {/* Bangunan Gudang Asal */}
      <mesh position={[0, 0.11, 0]} castShadow>
        <boxGeometry args={[0.28, 0.22, 0.24]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.26, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.22, 0.12, 4]} />
        <meshStandardMaterial color="#42B883" roughness={0.6} />
      </mesh>
      {!hideHtmlLabels && (
        <Html
          position={[0, 0.48, 0]}
          center
          portal={htmlPortalRef as React.RefObject<HTMLElement> | undefined}
          zIndexRange={[15, 0]}
        >
          <div className="pointer-events-none whitespace-nowrap rounded-lg border border-[#42B883] bg-[#DDF2D7] px-2 py-0.5 text-[9px] font-extrabold text-[#285943] shadow-sm">
            Gudang Asal · {label}
          </div>
        </Html>
      )}
    </group>
  );
}

function TargetMarketMarker({
  position,
  label,
  hideHtmlLabels = false,
  htmlPortalRef,
}: {
  position: [number, number, number];
  label: string;
  hideHtmlLabels?: boolean;
  htmlPortalRef?: React.RefObject<HTMLElement | null>;
}) {
  return (
    <group position={position}>
      {/* Kios Pasar Tujuan beratap koral-kuning */}
      <mesh position={[0, 0.09, 0]} castShadow>
        <boxGeometry args={[0.26, 0.18, 0.2]} />
        <meshStandardMaterial color="#FFF2C7" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.21, 0]} castShadow>
        <boxGeometry args={[0.31, 0.06, 0.25]} />
        <meshStandardMaterial color="#FF8A65" roughness={0.6} />
      </mesh>
      {!hideHtmlLabels && (
        <Html
          position={[0, 0.42, 0]}
          center
          portal={htmlPortalRef as React.RefObject<HTMLElement> | undefined}
          zIndexRange={[15, 0]}
        >
          <div className="pointer-events-none whitespace-nowrap rounded-lg border border-[#FF8A65] bg-[#FFE5DC] px-2 py-0.5 text-[9px] font-extrabold text-[#9F3518] shadow-sm">
            Pasar Tujuan · {label}
          </div>
        </Html>
      )}
    </group>
  );
}

export function DecisionStatusMarkers3D({
  pins,
  onSelectProvince,
  activeProvinceId = null,
  hideHtmlLabels = false,
  htmlPortalRef,
}: {
  pins: DecisionPin3D[];
  onSelectProvince: (provinsiId: string) => void;
  activeProvinceId?: string | null;
  hideHtmlLabels?: boolean;
  htmlPortalRef?: React.RefObject<HTMLElement | null>;
}) {
  const [hoveredPinId, setHoveredPinId] = useState<string | null>(null);
  if (pins.length === 0) return null;

  return (
    <group>
      {pins.map((pin) => {
        const belum = pin.statusTindakLanjut === 'belum_ditindaklanjuti';
        const showLabel =
          !hideHtmlLabels &&
          (hoveredPinId === pin.provinsiId || activeProvinceId === pin.provinsiId);

        return (
          <group
            key={pin.provinsiId}
            position={[pin.centroid[0] + 0.18, pin.topY + 0.16, pin.centroid[1] - 0.16]}
          >
            {/* Tiang pin status keputusan */}
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.28, 6]} />
              <meshStandardMaterial color="#285943" roughness={0.7} />
            </mesh>
            {/* Kepala penanda 3D */}
            <mesh
              position={[0, 0.34, 0]}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
                setHoveredPinId(pin.provinsiId);
              }}
              onPointerOut={() => {
                document.body.style.cursor = 'auto';
                setHoveredPinId((prev) => (prev === pin.provinsiId ? null : prev));
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectProvince(pin.provinsiId);
              }}
            >
              <octahedronGeometry args={[0.13, 0]} />
              <meshStandardMaterial
                color={belum ? '#FF8A65' : '#42B883'}
                emissive={belum ? '#FF8A65' : '#42B883'}
                emissiveIntensity={showLabel ? 0.65 : 0.42}
                roughness={0.35}
              />
            </mesh>
            {showLabel && (
              <Html
                position={[0, 0.56, 0]}
                center
                portal={htmlPortalRef as React.RefObject<HTMLElement> | undefined}
                zIndexRange={[15, 0]}
              >
                <button
                  type="button"
                  onClick={() => onSelectProvince(pin.provinsiId)}
                  className={`pointer-events-auto whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[9px] font-extrabold shadow-sm transition-transform hover:scale-105 ${
                    belum
                      ? 'border-[#FF8A65] bg-[#FFE5DC] text-[#9F3518]'
                      : 'border-[#42B883] bg-[#DDF2D7] text-[#285943]'
                  }`}
                >
                  {belum
                    ? `${pin.nama}: Belum ditindaklanjuti · ${pin.umurHari}h (CONTOH)`
                    : `${pin.nama}: ${pin.statusTindakLanjut} (CONTOH)`}
                </button>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

interface SimulationOverlay3DProps {
  visual: SimulationVisual3D | null;
  hideHtmlLabels?: boolean;
  htmlPortalRef?: React.RefObject<HTMLElement | null>;
}

export function SimulationOverlay3D({
  visual,
  hideHtmlLabels = false,
  htmlPortalRef,
}: SimulationOverlay3DProps) {
  const fdpRoute = useMemo(() => {
    if (!visual || visual.jenis !== 'fdp' || !visual.originCentroid) return null;

    const start = new THREE.Vector3(
      visual.originCentroid[0],
      0.35,
      visual.originCentroid[1],
    );
    const end = new THREE.Vector3(
      visual.targetCentroid[0],
      Math.max(0.45, visual.beforeHeight + 0.12),
      visual.targetCentroid[1],
    );
    const dist = start.distanceTo(end);
    const mid = new THREE.Vector3(
      (start.x + end.x) / 2,
      Math.max(1.8, Math.min(4.8, dist * 0.28)),
      (start.z + end.z) / 2,
    );

    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const tube = new THREE.TubeGeometry(curve, 40, 0.06, 8, false);
    const satuPulau = isRuteSatuPulau(visual.originProvinsiId, visual.targetProvinsiId);
    return { curve, tube, mid, satuPulau };
  }, [visual]);

  useEffect(() => {
    return () => {
      fdpRoute?.tube.dispose();
    };
  }, [fdpRoute]);

  if (!visual) return null;

  const [tx, tz] = visual.targetCentroid;
  const beforeH = Math.max(0.24, visual.beforeHeight);
  const afterH = Math.max(0.18, visual.afterHeight);

  return (
    <group>
      {/* Pilar Sebelum (padat) vs Sesudah (transparan, berlabel SIMULASI) di provinsi tujuan */}
      <group position={[tx, 0.05, tz]}>
        <mesh position={[-0.18, beforeH / 2, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.13, beforeH, 16]} />
          <meshStandardMaterial color="#FF8A65" roughness={0.55} />
        </mesh>

        <mesh position={[0.18, afterH / 2, 0]}>
          <cylinderGeometry args={[0.11, 0.13, afterH, 16]} />
          <meshStandardMaterial
            color="#42B883"
            transparent
            opacity={0.55}
            roughness={0.4}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.18, afterH + 0.01, 0]}>
          <ringGeometry args={[0.09, 0.14, 20]} />
          <meshBasicMaterial color="#285943" side={THREE.DoubleSide} />
        </mesh>

        {!hideHtmlLabels && (
          <Html
            position={[0, Math.max(beforeH, afterH) + 0.44, 0]}
            center
            portal={htmlPortalRef as React.RefObject<HTMLElement> | undefined}
            zIndexRange={[15, 0]}
          >
            <div className="pointer-events-none whitespace-nowrap rounded-xl border-2 border-[#42B883] bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#285943] shadow-md">
              <div>
                {visual.targetNama}:{' '}
                <span className="text-[#42B883]">
                  {visual.perubahanTengahPersen > 0 ? '+' : ''}
                  {visual.perubahanTengahPersen.toFixed(1).replace('.', ',')}%
                </span>{' '}
                (SIMULASI)
              </div>
              <div className="text-[9px] font-semibold text-[#527C63]">
                Koral padat: Sebelum · Hijau transparan: Sesudah
              </div>
            </div>
          </Html>
        )}
      </group>

      {/* Penanda Pasar Tujuan */}
      <TargetMarketMarker
        position={[tx + 0.34, beforeH + 0.08, tz + 0.18]}
        label={visual.targetNama}
        hideHtmlLabels={hideHtmlLabels}
        htmlPortalRef={htmlPortalRef}
      />

      {/* Garis Rute Lengkung FDP + Truk / Kapal Bergerak + Gudang Asal (Tingkat 3) */}
      {fdpRoute && visual.originCentroid && (
        <group>
          <mesh geometry={fdpRoute.tube}>
            <meshStandardMaterial
              color="#FFCF56"
              emissive="#FFCF56"
              emissiveIntensity={0.35}
              roughness={0.35}
            />
          </mesh>

          {/* Kendaraan low-poly bergerak: Truk (satu pulau) atau Kapal (antar pulau) */}
          <MovingFdpVehicles curve={fdpRoute.curve} satuPulau={fdpRoute.satuPulau} />

          {/* Penanda Gudang Asal */}
          <OriginWarehouseMarker
            position={[visual.originCentroid[0], 0.32, visual.originCentroid[1]]}
            label={visual.originNama ?? 'Asal'}
            hideHtmlLabels={hideHtmlLabels}
            htmlPortalRef={htmlPortalRef}
          />

          {!hideHtmlLabels && (
            <Html
              position={[fdpRoute.mid.x, fdpRoute.mid.y + 0.32, fdpRoute.mid.z]}
              center
              portal={htmlPortalRef as React.RefObject<HTMLElement> | undefined}
              zIndexRange={[15, 0]}
            >
              <div className="pointer-events-none whitespace-nowrap rounded-xl border border-[#FFCF56] bg-[#FFF2C7] px-2.5 py-1 text-[10px] font-bold text-[#7A5600] shadow-sm">
                <div>
                  FDP ({fdpRoute.satuPulau ? 'Truk Darat' : 'Kapal Laut'}):{' '}
                  {visual.originNama ?? 'Asal'} → {visual.targetNama}
                  {visual.jarakKm ? ` (~${visual.jarakKm} km garis lurus)` : ''}
                </div>
                <div className="text-[9px] font-medium">
                  Rute ilustrasi, bukan jalur jalan atau laut sebenarnya
                </div>
              </div>
            </Html>
          )}
        </group>
      )}
    </group>
  );
}
