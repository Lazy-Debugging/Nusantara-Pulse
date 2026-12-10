'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

export interface PropPlacement {
  x: number;
  y: number;
  z: number;
  scale?: number;
}

interface InstancedArchipelagoProps {
  treePlacements: PropPlacement[];
  warehousePlacements: PropPlacement[];
  lighthousePlacements: PropPlacement[];
}

export function InstancedArchipelagoProps({
  treePlacements,
  warehousePlacements,
  lighthousePlacements,
}: InstancedArchipelagoProps) {
  const trunkRef = useRef<THREE.InstancedMesh | null>(null);
  const canopyBottomRef = useRef<THREE.InstancedMesh | null>(null);
  const canopyTopRef = useRef<THREE.InstancedMesh | null>(null);

  const whBodyRef = useRef<THREE.InstancedMesh | null>(null);
  const whRoofRef = useRef<THREE.InstancedMesh | null>(null);

  const lhBodyRef = useRef<THREE.InstancedMesh | null>(null);
  const lhBeaconRef = useRef<THREE.InstancedMesh | null>(null);
  const lhCapRef = useRef<THREE.InstancedMesh | null>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (trunkRef.current && canopyBottomRef.current && canopyTopRef.current) {
      treePlacements.forEach((p, idx) => {
        const s = p.scale ?? 1;
        dummy.position.set(p.x, p.y + 0.07 * s, p.z);
        dummy.rotation.set(0, idx * 0.7, 0);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(p.x, p.y + 0.19 * s, p.z);
        dummy.updateMatrix();
        canopyBottomRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(p.x + 0.04 * s, p.y + 0.24 * s, p.z + 0.03 * s);
        dummy.updateMatrix();
        canopyTopRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
      canopyBottomRef.current.instanceMatrix.needsUpdate = true;
      canopyTopRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [treePlacements, dummy]);

  useEffect(() => {
    if (whBodyRef.current && whRoofRef.current) {
      warehousePlacements.forEach((p, idx) => {
        const s = p.scale ?? 1;
        dummy.position.set(p.x, p.y + 0.06 * s, p.z);
        dummy.rotation.set(0, (idx % 4) * 0.4, 0);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        whBodyRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(p.x, p.y + 0.16 * s, p.z);
        dummy.rotation.set(0, (idx % 4) * 0.4 + Math.PI / 4, 0);
        dummy.updateMatrix();
        whRoofRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      whBodyRef.current.instanceMatrix.needsUpdate = true;
      whRoofRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [warehousePlacements, dummy]);

  useEffect(() => {
    if (lhBodyRef.current && lhBeaconRef.current && lhCapRef.current) {
      lighthousePlacements.forEach((p, idx) => {
        const s = p.scale ?? 1;
        dummy.position.set(p.x, p.y + 0.16 * s, p.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        lhBodyRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(p.x, p.y + 0.35 * s, p.z);
        dummy.updateMatrix();
        lhBeaconRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(p.x, p.y + 0.42 * s, p.z);
        dummy.updateMatrix();
        lhCapRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      lhBodyRef.current.instanceMatrix.needsUpdate = true;
      lhBeaconRef.current.instanceMatrix.needsUpdate = true;
      lhCapRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [lighthousePlacements, dummy]);

  return (
    <group>
      {treePlacements.length > 0 && (
        <>
          <instancedMesh
            ref={trunkRef}
            args={[undefined, undefined, treePlacements.length]}
            castShadow
          >
            <cylinderGeometry args={[0.022, 0.032, 0.15, 6]} />
            <meshStandardMaterial color="#B57B4C" roughness={0.9} />
          </instancedMesh>
          <instancedMesh
            ref={canopyBottomRef}
            args={[undefined, undefined, treePlacements.length]}
            castShadow
          >
            <sphereGeometry args={[0.095, 7, 6]} />
            <meshStandardMaterial color="#42B883" roughness={0.75} />
          </instancedMesh>
          <instancedMesh
            ref={canopyTopRef}
            args={[undefined, undefined, treePlacements.length]}
            castShadow
          >
            <sphereGeometry args={[0.068, 7, 6]} />
            <meshStandardMaterial color="#8ED081" roughness={0.75} />
          </instancedMesh>
        </>
      )}

      {warehousePlacements.length > 0 && (
        <>
          <instancedMesh
            ref={whBodyRef}
            args={[undefined, undefined, warehousePlacements.length]}
            castShadow
          >
            <boxGeometry args={[0.17, 0.12, 0.14]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.7} />
          </instancedMesh>
          <instancedMesh
            ref={whRoofRef}
            args={[undefined, undefined, warehousePlacements.length]}
            castShadow
          >
            <coneGeometry args={[0.14, 0.09, 4]} />
            <meshStandardMaterial color="#FF8A65" roughness={0.65} />
          </instancedMesh>
        </>
      )}

      {lighthousePlacements.length > 0 && (
        <>
          <instancedMesh
            ref={lhBodyRef}
            args={[undefined, undefined, lighthousePlacements.length]}
            castShadow
          >
            <cylinderGeometry args={[0.042, 0.072, 0.32, 8]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.6} />
          </instancedMesh>
          <instancedMesh
            ref={lhBeaconRef}
            args={[undefined, undefined, lighthousePlacements.length]}
          >
            <cylinderGeometry args={[0.048, 0.048, 0.07, 8]} />
            <meshStandardMaterial
              color="#FFCF56"
              emissive="#FFCF56"
              emissiveIntensity={0.45}
              roughness={0.3}
            />
          </instancedMesh>
          <instancedMesh
            ref={lhCapRef}
            args={[undefined, undefined, lighthousePlacements.length]}
          >
            <coneGeometry args={[0.06, 0.07, 8]} />
            <meshStandardMaterial color="#285943" roughness={0.7} />
          </instancedMesh>
        </>
      )}
    </group>
  );
}
