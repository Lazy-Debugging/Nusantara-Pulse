import type {
  HasilSimulasi,
  Komoditas,
  Prakiraan,
  RingkasanProvinsi,
  Skenario,
  TitikHarga,
} from '@/lib/types';
import {
  FIXTURE_RINGKASAN,
  buatDeretFixture,
  buatPrakiraanFixture,
  buatSimulasiFixture,
} from '@/lib/data/fixtures';

/**
 * Mengembalikan ringkasan provinsi untuk komoditas dan tanggal tertentu.
 * Pada Prompt 0 (Fondasi), fungsi ini mengembalikan data fixture berlabel CONTOH.
 */
export function getRingkasan(
  komoditas: Komoditas,
  tanggal?: string,
): RingkasanProvinsi[] {
  void tanggal;
  return FIXTURE_RINGKASAN[komoditas];
}

/**
 * Mengembalikan deret waktu harga historis untuk satu provinsi dan komoditas.
 * Pada Prompt 0 (Fondasi), fungsi ini mengembalikan deret fixture berlabel CONTOH.
 */
export function getDeret(
  provinsiId: string,
  komoditas: Komoditas,
): TitikHarga[] {
  const item = FIXTURE_RINGKASAN[komoditas].find(
    (prov) => prov.provinsiId === provinsiId,
  );
  return buatDeretFixture(item?.harga ?? null);
}

/**
 * Mengembalikan prakiraan harga 7 atau 14 hari mulai dari tanggal referensi.
 * Pada Prompt 0 (Fondasi), fungsi ini mengembalikan prakiraan fixture berlabel CONTOH.
 */
export function getPrakiraan(
  provinsiId: string,
  komoditas: Komoditas,
  tanggal: string,
  horizon: 7 | 14,
): Prakiraan {
  void tanggal;
  const item = FIXTURE_RINGKASAN[komoditas].find(
    (prov) => prov.provinsiId === provinsiId,
  );
  return buatPrakiraanFixture(item?.harga ?? null, horizon);
}

/**
 * Mensimulasikan skenario intervensi harga pangan.
 * Pada Prompt 0 (Fondasi), fungsi ini mengembalikan hasil simulasi fixture berlabel CONTOH.
 */
export function simulasikan(skenario: Skenario): HasilSimulasi {
  return buatSimulasiFixture(skenario);
}
