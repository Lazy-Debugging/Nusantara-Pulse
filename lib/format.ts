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

export const LABEL_KOMODITAS: Record<Komoditas, string> = {
  beras: 'Beras',
  cabai_merah: 'Cabai Merah',
  bawang_merah: 'Bawang Merah',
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
