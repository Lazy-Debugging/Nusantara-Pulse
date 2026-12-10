'use client';

import { useEffect, useState } from 'react';
import * as THREE from 'three';
import {
  projectLonLatToShape,
  type GeoFeatureCollection,
  type Ring2D,
} from '@/components/scene/geo/indonesiaGeo';

export interface WorldBackdropData {
  shapes: THREE.Shape[];
  blockedRings: Ring2D[];
}

let cachedWorld: WorldBackdropData | null = null;
let inflightWorld: Promise<WorldBackdropData> | null = null;

function buildWorldData(collection: GeoFeatureCollection): WorldBackdropData {
  const shapes: THREE.Shape[] = [];
  const blockedRings: Ring2D[] = [];

  for (const feature of collection.features) {
    const polygons =
      feature.geometry.type === 'Polygon'
        ? [feature.geometry.coordinates]
        : feature.geometry.coordinates;

    for (const poly of polygons) {
      const outer = poly[0];
      if (!outer || outer.length < 3) continue;

      const pts: [number, number][] = [];
      for (const coord of outer) {
        const lon = coord[0];
        const lat = coord[1];
        if (lon === undefined || lat === undefined) continue;
        const [sx, sy] = projectLonLatToShape(lon, lat);
        const prev = pts[pts.length - 1];
        if (!prev || Math.hypot(sx - prev[0], sy - prev[1]) > 1e-3) {
          pts.push([sx, sy]);
        }
      }
      if (pts.length >= 2) {
        const first = pts[0]!;
        const last = pts[pts.length - 1]!;
        if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 1e-3) {
          pts.pop();
        }
      }
      if (pts.length < 3) continue;

      const shape = new THREE.Shape();
      shape.moveTo(pts[0]![0], pts[0]![1]);
      for (let i = 1; i < pts.length; i++) {
        shape.lineTo(pts[i]![0], pts[i]![1]);
      }
      shape.closePath();
      shapes.push(shape);

      // Simpan ring kolisi untuk daratan negara tetangga yang dekat dengan zona jelajah Indonesia
      const worldPts: [number, number][] = [];
      let minX = Infinity;
      let maxX = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (const [sx, sy] of pts) {
        const wx = sx;
        const wz = -sy;
        worldPts.push([wx, wz]);
        if (wx < minX) minX = wx;
        if (wx > maxX) maxX = wx;
        if (wz < minZ) minZ = wz;
        if (wz > maxZ) maxZ = wz;
      }

      if (maxX >= -12.5 && minX <= 12.5 && maxZ >= -6.5 && minZ <= 6.5) {
        blockedRings.push({ points: worldPts, minX, maxX, minZ, maxZ });
      }
    }
  }
  return { shapes, blockedRings };
}

function loadWorldData(): Promise<WorldBackdropData> {
  if (cachedWorld) return Promise.resolve(cachedWorld);
  if (inflightWorld) return inflightWorld;

  inflightWorld = fetch('/geo/world-backdrop-110m.geojson')
    .then((res) => {
      if (!res.ok) throw new Error(`World GeoJSON HTTP ${res.status}`);
      return res.json() as Promise<GeoFeatureCollection>;
    })
    .then((col) => {
      const built = buildWorldData(col);
      cachedWorld = built;
      return built;
    })
    .catch((err) => {
      inflightWorld = null;
      throw err;
    });

  return inflightWorld;
}

export function useWorldBackdrop(): WorldBackdropData | null {
  const [data, setData] = useState<WorldBackdropData | null>(cachedWorld);

  useEffect(() => {
    if (cachedWorld) return;
    let cancelled = false;
    loadWorldData()
      .then((built) => {
        if (!cancelled) setData(built);
      })
      .catch(() => {
        // Peta dunia adalah latar dekoratif; jika gagal dimuat, peta Indonesia tetap normal
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return data;
}
