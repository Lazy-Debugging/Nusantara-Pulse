'use client';

import { useEffect, useState } from 'react';
import {
  buildProvinceGeoModels,
  type GeoFeatureCollection,
  type ProvinceGeoModel,
} from '@/components/scene/geo/indonesiaGeo';

let cachedModels: ProvinceGeoModel[] | null = null;
let inflightPromise: Promise<ProvinceGeoModel[]> | null = null;

export function loadIndonesiaGeoModels(): Promise<ProvinceGeoModel[]> {
  if (cachedModels) return Promise.resolve(cachedModels);
  if (inflightPromise) return inflightPromise;

  inflightPromise = fetch('/geo/indonesia-38-provinsi.geojson')
    .then((res) => {
      if (!res.ok) {
        throw new Error(`Gagal memuat GeoJSON (${res.status})`);
      }
      return res.json() as Promise<GeoFeatureCollection>;
    })
    .then((collection) => {
      const built = buildProvinceGeoModels(collection);
      cachedModels = built;
      return built;
    })
    .catch((err) => {
      inflightPromise = null;
      throw err;
    });

  return inflightPromise;
}

export function useIndonesiaGeo() {
  const [models, setModels] = useState<ProvinceGeoModel[] | null>(cachedModels);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cachedModels) return;
    let cancelled = false;
    loadIndonesiaGeoModels()
      .then((built) => {
        if (!cancelled) setModels(built);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Gagal memuat peta GeoJSON');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return {
    models,
    loading: models === null && error === null,
    error,
  };
}
