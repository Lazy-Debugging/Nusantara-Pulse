import type { Komoditas, RingkasanProvinsi, Risiko, TitikHarga } from '@/lib/types';

export const AMBANG_SIAGA_PERSEN = 10;
export const AMBANG_WASPADA_PERSEN = 5;
export const BATAS_USANG_HARI = 7;
export const JENDELA_MEDIAN_HARI = 30;

const MS_PER_HARI = 86_400_000;

export function parseIsoUtcMs(iso: string): number {
  const parts = iso.split('-').map(Number);
  const y = parts[0] ?? 1970;
  const m = parts[1] ?? 1;
  const d = parts[2] ?? 1;
  return Date.UTC(y, m - 1, d);
}

export function selisihHariKalender(isoAwal: string, isoAkhir: string): number {
  return Math.round((parseIsoUtcMs(isoAkhir) - parseIsoUtcMs(isoAwal)) / MS_PER_HARI);
}

export function geserHariKalender(iso: string, deltaHari: number): string {
  const dt = new Date(parseIsoUtcMs(iso) + deltaHari * MS_PER_HARI);
  return dt.toISOString().slice(0, 10);
}

export function hitungMedian(nilai: number[]): number | null {
  if (nilai.length === 0) return null;
  const urut = [...nilai].sort((a, b) => a - b);
  const tengah = Math.floor(urut.length / 2);
  if (urut.length % 2 === 1) {
    return urut[tengah] ?? null;
  }
  const kiri = urut[tengah - 1];
  const kanan = urut[tengah];
  if (kiri === undefined || kanan === undefined) return null;
  return (kiri + kanan) / 2;
}

function bulatkanSatuDesimal(val: number): number {
  return Math.round(val * 10) / 10;
}

function formatRupiahRingkas(nilai: number): string {
  return `Rp ${Math.round(nilai).toLocaleString('id-ID')}`;
}

export interface EvaluasiPeringatanInput {
  provinsiId: string;
  nama: string;
  komoditas: Komoditas;
  deret: TitikHarga[];
  tanggalAcuan: string;
  hetHap?: number | null;
  alasanTanpaDataKhusus?: string;
}

/**
 * Mengevaluasi status peringatan provinsi pada tanggalAcuan (PRD bagian 5.1).
 * Hanya membaca titik harga dengan tanggal <= tanggalAcuan (bebas kebocoran masa depan).
 */
export function evaluasiPeringatan({
  provinsiId,
  nama,
  komoditas,
  deret,
  tanggalAcuan,
  hetHap = null,
  alasanTanpaDataKhusus,
}: EvaluasiPeringatanInput): RingkasanProvinsi {
  const sampaiT = deret
    .filter((titik) => titik.tanggal <= tanggalAcuan && Number.isFinite(titik.harga) && titik.harga > 0)
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));

  const terakhir = sampaiT[sampaiT.length - 1];
  if (!terakhir) {
    return {
      provinsiId,
      nama,
      komoditas,
      harga: null,
      tanggal: null,
      perubahan7h: null,
      selisihMedian30h: null,
      risiko: 'tanpa_data',
      alasan: [
        alasanTanpaDataKhusus ??
          'Data tidak tersedia pada PIHPS Nasional hingga tanggal acuan.',
      ],
    };
  }

  const umurHari = selisihHariKalender(terakhir.tanggal, tanggalAcuan);
  if (umurHari > BATAS_USANG_HARI) {
    return {
      provinsiId,
      nama,
      komoditas,
      harga: null,
      tanggal: terakhir.tanggal,
      perubahan7h: null,
      selisihMedian30h: null,
      risiko: 'tanpa_data',
      alasan: [
        `Data terakhir (${terakhir.tanggal}) lebih tua dari ${BATAS_USANG_HARI} hari terhadap ${tanggalAcuan} (${umurHari} hari).`,
      ],
    };
  }

  const batas30Hari = geserHariKalender(tanggalAcuan, -JENDELA_MEDIAN_HARI);
  const jendela30h = sampaiT.filter((t) => t.tanggal >= batas30Hari).map((t) => t.harga);
  const median30h = hitungMedian(jendela30h);

  if (median30h === null || median30h <= 0) {
    return {
      provinsiId,
      nama,
      komoditas,
      harga: terakhir.harga,
      tanggal: terakhir.tanggal,
      perubahan7h: null,
      selisihMedian30h: null,
      risiko: 'tanpa_data',
      alasan: ['Data 30 hari terakhir tidak mencukupi untuk menghitung median acuan.'],
    };
  }

  const selisihMedian30h = bulatkanSatuDesimal(((terakhir.harga - median30h) / median30h) * 100);

  // Perubahan 7 hari kalender: bandingkan dengan pengamatan terakhir pada/sebelum (tanggalAcuan - 7 hari)
  const batas7Hari = geserHariKalender(tanggalAcuan, -7);
  let titik7HariLalu: TitikHarga | null = null;
  for (let i = sampaiT.length - 1; i >= 0; i--) {
    const kandidat = sampaiT[i];
    if (kandidat && kandidat.tanggal <= batas7Hari) {
      titik7HariLalu = kandidat;
      break;
    }
  }
  const perubahan7h =
    titik7HariLalu && titik7HariLalu.harga > 0
      ? bulatkanSatuDesimal(((terakhir.harga - titik7HariLalu.harga) / titik7HariLalu.harga) * 100)
      : null;

  const alasan: string[] = [];
  let risiko: Risiko = 'normal';

  const melebihiHet = hetHap !== null && hetHap > 0 && terakhir.harga > hetHap;
  const tandaSelisih = selisihMedian30h > 0 ? '+' : '';
  const selisihId = selisihMedian30h.toFixed(1).replace('.', ',');

  if (melebihiHet) {
    risiko = 'siaga';
    alasan.push(
      `Harga terakhir ${formatRupiahRingkas(terakhir.harga)} melampaui HET/HAP ${formatRupiahRingkas(hetHap)}.`,
    );
  }

  if (selisihMedian30h >= AMBANG_SIAGA_PERSEN) {
    risiko = 'siaga';
    alasan.push(
      `[ASUMSI ambang tim] Selisih terhadap median 30 hari (${formatRupiahRingkas(median30h)}): ${tandaSelisih}${selisihId}% (ambang Siaga ≥ ${AMBANG_SIAGA_PERSEN}%).`,
    );
  } else if (selisihMedian30h >= AMBANG_WASPADA_PERSEN) {
    if (risiko !== 'siaga') risiko = 'waspada';
    alasan.push(
      `[ASUMSI ambang tim] Selisih terhadap median 30 hari (${formatRupiahRingkas(median30h)}): ${tandaSelisih}${selisihId}% (ambang Waspada ≥ ${AMBANG_WASPADA_PERSEN}%).`,
    );
  } else if (risiko === 'normal') {
    alasan.push(
      `[ASUMSI ambang tim] Selisih terhadap median 30 hari (${formatRupiahRingkas(median30h)}): ${tandaSelisih}${selisihId}% (dalam batas Normal < ${AMBANG_WASPADA_PERSEN}%).`,
    );
  }

  if (perubahan7h !== null) {
    const tanda7h = perubahan7h > 0 ? '+' : '';
    const perubahan7hId = perubahan7h.toFixed(1).replace('.', ',');
    alasan.push(`Perubahan 7 hari terakhir: ${tanda7h}${perubahan7hId}%.`);
  }

  return {
    provinsiId,
    nama,
    komoditas,
    harga: terakhir.harga,
    tanggal: terakhir.tanggal,
    perubahan7h,
    selisihMedian30h,
    risiko,
    alasan,
  };
}
