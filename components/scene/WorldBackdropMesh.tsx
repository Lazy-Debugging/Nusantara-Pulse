'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

/**
 * Menampilkan daratan seluruh dunia (kecuali Indonesia) sebagai latar non-interaktif
 * dalam 1 draw call agar Indonesia tetap menjadi fokus utama yang bisa di-roaming & diperiksa.
 */
export function WorldBackdropMesh({ shapes }: { shapes: THREE.Shape[] | null }) {
  const geometry = useMemo(() => {
    if (!shapes || shapes.length === 0) return null;
    const geom = new THREE.ExtrudeGeometry(shapes, {
      depth: 0.085,
      bevelEnabled: false,
      curveSegments: 1,
      steps: 1,
    });
    geom.rotateX(-Math.PI / 2);
    return geom;
  }, [shapes]);

  useEffect(() => {
    return () => {
      geometry?.dispose();
    };
  }, [geometry]);

  if (!geometry) return null;

  return (
    <mesh geometry={geometry} position={[0, -0.02, 0]} receiveShadow>
      <meshStandardMaterial color="#B7DDD1" roughness={0.92} metalness={0.02} />
    </mesh>
  );
}
