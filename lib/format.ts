import type { JenisTindakan, Komoditas, Risiko } from '@/lib/types';

const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const tanggalFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatRupiah(nilai: number | null): string {
  if (nilai === null || Number.isNaN(nilai)) return 'Data tidak tersedia';
  return rupiahFormatter.format(nilai);
}

export function formatPersen(nilai: number | null): string {
  if (nilai === null || Number.isNaN(nilai)) return 'Data tidak tersedia';
  const tanda = nilai > 0 ? '+' : '';
  return `${tanda}${nilai.toFixed(1).replace('.', ',')}%`;
}

export function formatTanggalIndonesia(tanggalIso: string | null): string {
  if (!tanggalIso) return 'Data tidak tersedia';
  const parsed = new Date(`${tanggalIso}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return tanggalIso;
  return tanggalFormatter.format(parsed);
}

const isoWibFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Mengembalikan tanggal hari ini (YYYY-MM-DD) menurut zona waktu WIB (Asia/Jakarta)
 * agar konsisten antara server dan klien tanpa hardcode tanggal.
 */
export function getTanggalHariIniWib(): string {
  return isoWibFormatter.format(new Date());
}

export const DAFTAR_KOMODITAS: Komoditas[] = [
  'beras',
  'daging_ayam',
  'daging_sapi',
  'telur_ayam',
  'bawang_merah',
  'bawang_putih',
  'cabai_merah',
  'cabai_rawit',
  'minyak_goreng',
  'gula_pasir',
];

export const LABEL_KOMODITAS: Record<Komoditas, string> = {
  beras: 'Beras',
  daging_ayam: 'Daging Ayam',
  daging_sapi: 'Daging Sapi',
  telur_ayam: 'Telur Ayam',
  bawang_merah: 'Bawang Merah',
  bawang_putih: 'Bawang Putih',
  cabai_merah: 'Cabai Merah',
  cabai_rawit: 'Cabai Rawit',
  minyak_goreng: 'Minyak Goreng',
  gula_pasir: 'Gula Pasir',
};

export const LABEL_RISIKO: Record<Risiko, string> = {
  siaga: 'Siaga',
  waspada: 'Waspada',
  normal: 'Normal',
  tanpa_data: 'Data tidak tersedia',
};

export const LABEL_TINDAKAN: Record<JenisTindakan, string> = {
  tanpa_tindakan: 'Tanpa Tindakan',
  gpm: 'Gerakan Pangan Murah (GPM)',
  fdp: 'Fasilitasi Distribusi Pangan (FDP)',
  sphp: 'Penyaluran SPHP',
};
