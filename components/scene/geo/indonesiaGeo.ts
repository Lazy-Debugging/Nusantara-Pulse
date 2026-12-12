import * as THREE from 'three';

export interface GeoFeatureProperties {
  KODE_PROV?: string;
  PROVINSI?: string;
}

export interface GeoPolygonFeature {
  type: 'Feature';
  properties: GeoFeatureProperties;
  geometry:
    | { type: 'Polygon'; coordinates: number[][][] }
    | { type: 'MultiPolygon'; coordinates: number[][][][] };
}

export interface GeoFeatureCollection {
  type: 'FeatureCollection';
  features: GeoPolygonFeature[];
}

export interface Ring2D {
  points: [number, number][]; // [worldX, worldZ]
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ProvinceGeoModel {
  provinsiId: string;
  nama: string;
  centroid: [number, number]; // [worldX, worldZ]
  totalArea: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  shapes: THREE.Shape[];
  outerRingsWorld: Ring2D[];
  propPositions: [number, number][];
}

const CENTER_LON = 118.0;
const CENTER_LAT = -2.55;
const SCALE = 0.88;

const NORMALISASI_KODE_PAPUA: Record<string, string> = {
  Papua: '91',
  'Papua Barat': '92',
  'Papua Selatan': '93',
  'Papua Tengah': '94',
  'Papua Pegunungan': '95',
  'Papua Barat Daya': '96',
};

export function normalisasiKodeProvinsi(props: GeoFeatureProperties): string {
  const nama = (props.PROVINSI ?? '').trim();
  const kodePapua = NORMALISASI_KODE_PAPUA[nama];
  if (kodePapua) return kodePapua;
  return (props.KODE_PROV ?? nama).trim();
}

export function projectLonLatToShape(lon: number, lat: number): [number, number] {
  const shapeX = (lon - CENTER_LON) * SCALE;
  const shapeY = (lat - CENTER_LAT) * SCALE;
  return [shapeX, shapeY];
}

function cleanRing(rawRing: number[][]): [number, number][] {
  const pts: [number, number][] = [];
  for (const coord of rawRing) {
    const lon = coord[0];
    const lat = coord[1];
    if (lon === undefined || lat === undefined) continue;
    const [sx, sy] = projectLonLatToShape(lon, lat);
    const prev = pts[pts.length - 1];
    if (!prev || Math.hypot(sx - prev[0], sy - prev[1]) > 1e-4) {
      pts.push([sx, sy]);
    }
  }
  if (pts.length >= 2) {
    const first = pts[0]!;
    const last = pts[pts.length - 1]!;
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 1e-4) {
      pts.pop();
    }
  }
  return pts;
}

function ringSignedArea(pts: [number, number][]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i]!;
    const [x2, y2] = pts[(i + 1) % pts.length]!;
    area += x1 * y2 - x2 * y1;
  }
  return area / 2;
}

function ringCentroid(pts: [number, number][]): [number, number] {
  if (pts.length === 0) return [0, 0];
  let sx = 0;
  let sy = 0;
  for (const [x, y] of pts) {
    sx += x;
    sy += y;
  }
  return [sx / pts.length, sy / pts.length];
}

export function buildProvinceGeoModels(collection: GeoFeatureCollection): ProvinceGeoModel[] {
  const models: ProvinceGeoModel[] = [];

  for (const feature of collection.features) {
    const provinsiId = normalisasiKodeProvinsi(feature.properties);
    const nama = (feature.properties.PROVINSI ?? provinsiId).trim();
    const polygons =
      feature.geometry.type === 'Polygon'
        ? [feature.geometry.coordinates]
        : feature.geometry.coordinates;

    const shapes: THREE.Shape[] = [];
    const outerRingsWorld: Ring2D[] = [];
    const propPositions: [number, number][] = [];

    let totalArea = 0;
    let bestArea = -1;
    let bestCentroid: [number, number] = [0, 0];
    let gMinX = Infinity;
    let gMaxX = -Infinity;
    let gMinZ = Infinity;
    let gMaxZ = -Infinity;

    for (const poly of polygons) {
      const outerRaw = poly[0];
      if (!outerRaw) continue;
      const outerPts = cleanRing(outerRaw);
      if (outerPts.length < 3) continue;

      const area = Math.abs(ringSignedArea(outerPts));
      if (area < 1e-6) continue;
      totalArea += area;

      const shape = new THREE.Shape();
      shape.moveTo(outerPts[0]![0], outerPts[0]![1]);
      for (let i = 1; i < outerPts.length; i++) {
        shape.lineTo(outerPts[i]![0], outerPts[i]![1]);
      }
      shape.closePath();

      // Lubang poligon (holes) untuk GeoJSON Polygon / MultiPolygon
      for (let h = 1; h < poly.length; h++) {
        const holeRaw = poly[h];
        if (!holeRaw) continue;
        const holePts = cleanRing(holeRaw);
        if (holePts.length < 3) continue;
        const holePath = new THREE.Path();
        holePath.moveTo(holePts[0]![0], holePts[0]![1]);
        for (let i = 1; i < holePts.length; i++) {
          holePath.lineTo(holePts[i]![0], holePts[i]![1]);
        }
        holePath.closePath();
        shape.holes.push(holePath);
      }

      shapes.push(shape);

      // Konversi koordinat shape (x, y) ke koordinat dunia 3D (x, z = -y)
      const worldPts: [number, number][] = [];
      let rMinX = Infinity;
      let rMaxX = -Infinity;
      let rMinZ = Infinity;
      let rMaxZ = -Infinity;
      for (const [sx, sy] of outerPts) {
        const wx = sx;
        const wz = -sy;
        worldPts.push([wx, wz]);
        if (wx < rMinX) rMinX = wx;
        if (wx > rMaxX) rMaxX = wx;
        if (wz < rMinZ) rMinZ = wz;
        if (wz > rMaxZ) rMaxZ = wz;
        if (wx < gMinX) gMinX = wx;
        if (wx > gMaxX) gMaxX = wx;
        if (wz < gMinZ) gMinZ = wz;
        if (wz > gMaxZ) gMaxZ = wz;
      }

      outerRingsWorld.push({
        points: worldPts,
        minX: rMinX,
        maxX: rMaxX,
        minZ: rMinZ,
        maxZ: rMaxZ,
      });

      const [cx, cy] = ringCentroid(outerPts);
      const worldCentroid: [number, number] = [cx, -cy];
      if (area > bestArea) {
        bestArea = area;
        bestCentroid = worldCentroid;
      }
      if (area > 0.16) {
        propPositions.push(worldCentroid);
      }
    }

    if (shapes.length === 0) continue;

    if (propPositions.length === 0) {
      propPositions.push(bestCentroid);
    }

    models.push({
      provinsiId,
      nama,
      centroid: bestCentroid,
      totalArea,
      minX: gMinX,
      maxX: gMaxX,
      minZ: gMinZ,
      maxZ: gMaxZ,
      shapes,
      outerRingsWorld,
      propPositions,
    });
  }

  return models;
}

export function pointInRing(px: number, pz: number, ring: Ring2D): boolean {
  if (px < ring.minX || px > ring.maxX || pz < ring.minZ || pz > ring.maxZ) {
    return false;
  }
  const pts = ring.points;
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i]!;
    const [xj, zj] = pts[j]!;
    const intersect =
      zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function findProvinceAtPoint(
  px: number,
  pz: number,
  provinces: ProvinceGeoModel[],
): ProvinceGeoModel | null {
  for (const prov of provinces) {
    if (px < prov.minX || px > prov.maxX || pz < prov.minZ || pz > prov.maxZ) {
      continue;
    }
    for (const ring of prov.outerRingsWorld) {
      if (pointInRing(px, pz, ring)) {
        return prov;
      }
    }
  }
  return null;
}
