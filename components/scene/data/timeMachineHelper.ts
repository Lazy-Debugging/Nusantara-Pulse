import type {
  HasilSimulasi,
  JenisTindakan,
  Komoditas,
  Prakiraan,
  RingkasanProvinsi,
  Skenario,
  TitikHarga,
} from '@/lib/types';
import {
  getDeret,
  getPrakiraan,
  getRingkasan,
  getTanggalTersedia,
  simulasikan,
} from '@/lib/data';
import {
  ASUMSI_KONSUMSI_14H_TON,
  cariKandidatAsalFdp,
} from '@/lib/model/simulasi';

/**
 * Seluruh tanggal hari kerja PIHPS Nasional (12 Jun 2026 - 11 Des 2026) untuk Mesin Waktu.
 */
export const TANGGAL_HISTORIS_PIHPS: string[] = getTanggalTersedia('cabai_merah');

export const TANGGAL_TERAKHIR_PIHPS: string =
  TANGGAL_HISTORIS_PIHPS[TANGGAL_HISTORIS_PIHPS.length - 1] ?? '2026-12-11';

/**
 * Mengembalikan ringkasan 38 provinsi pada tanggal historis T dengan HANYA memakai data <= T
 * dari snapshot PIHPS Nasional asli (Jalur B1).
 */
export function getRingkasanPadaTanggal(
  komoditas: Komoditas,
  tanggal: string,
): RingkasanProvinsi[] {
  return getRingkasan(komoditas, tanggal);
}

/**
 * Mengembalikan deret historis <= T (maks. 30 titik terakhir agar grafik rapi),
 * prakiraan statistik resmi hasil uji bergulir (data <= T), serta deret aktual > T
 * untuk tombol "Tampilkan yang sebenarnya terjadi".
 */
export function getPrakiraanMesinWaktu(
  provinsiId: string,
  komoditas: Komoditas,
  tanggal: string,
  horizon: 7 | 14,
): {
  deretSampaiT: TitikHarga[];
  aktualSetelahT: TitikHarga[];
  prakiraan: Prakiraan;
} {
  const deretPenuh = getDeret(provinsiId, komoditas);
  const semuaSampaiT = deretPenuh.filter((d) => d.tanggal <= tanggal);
  const deretSampaiT = semuaSampaiT.slice(-30);
  const aktualSetelahT = deretPenuh.filter((d) => d.tanggal > tanggal);
  const prakiraan = getPrakiraan(provinsiId, komoditas, tanggal, horizon);

  return {
    deretSampaiT,
    aktualSetelahT,
    prakiraan,
  };
}

/**
 * Memanggil fungsi murni simulasikan() dari Jalur B2 (PRD 5.3) dengan opsi konsumsi pengguna.
 */
export function jalankanSimulasiMurni(
  skenario: Skenario,
  konsumsiPeriodeTon?: number,
): HasilSimulasi {
  if (konsumsiPeriodeTon !== undefined) {
    return simulasikan(skenario, { konsumsiPeriodeTon });
  }
  return simulasikan(skenario);
}

export function getKonsumsiDefaultTon(komoditas: Komoditas): number {
  return ASUMSI_KONSUMSI_14H_TON[komoditas];
}

export function getKandidatAsalFdp(
  tujuanProvinsiId: string,
  ringkasan: RingkasanProvinsi[],
): RingkasanProvinsi[] {
  return cariKandidatAsalFdp(ringkasan, tujuanProvinsiId).kandidat;
}

export const OPSI_TINDAKAN_SIMULATOR: {
  jenis: JenisTindakan;
  label: string;
  singkat: string;
}[] = [
  { jenis: 'tanpa_tindakan', label: 'Tanpa Tindakan', singkat: 'Baseline' },
  { jenis: 'gpm', label: 'Gerakan Pangan Murah (GPM)', singkat: 'GPM' },
  { jenis: 'fdp', label: 'Fasilitasi Distribusi Pangan (FDP)', singkat: 'FDP' },
  { jenis: 'sphp', label: 'Penyaluran SPHP (Khusus Beras)', singkat: 'SPHP' },
];
