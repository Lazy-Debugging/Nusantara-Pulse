export type TropicalModelKey =
  | 'karakter'
  | 'pohon'
  | 'gudang'
  | 'pasar'
  | 'mercusuar'
  | 'truk'
  | 'kapal';

export interface ModelSpec {
  path: string;
  tersedia: boolean;
  scale: number;
}

/**
 * Manifes aset .glb buatan tim (Opsi A: Blockbench / Blender).
 * Selama `false`, sistem otomatis merender geometri prosedural tanpa permintaan jaringan 404.
 */
export const MODEL_MANIFEST: Record<TropicalModelKey, ModelSpec> = {
  karakter: { path: '/models/karakter-presiden.glb', tersedia: true, scale: 0.155 },
  pohon: { path: '/models/pohon-tropis.glb', tersedia: false, scale: 1 },
  gudang: { path: '/models/gudang.glb', tersedia: false, scale: 1 },
  pasar: { path: '/models/pasar.glb', tersedia: false, scale: 1 },
  mercusuar: { path: '/models/mercusuar.glb', tersedia: false, scale: 1 },
  truk: { path: '/models/truk.glb', tersedia: false, scale: 1 },
  kapal: { path: '/models/kapal-nusantara.glb', tersedia: true, scale: 0.16 },
};
