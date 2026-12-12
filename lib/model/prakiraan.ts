import type { Prakiraan, TitikHarga } from '@/lib/types';
import { parseIsoUtcMs } from '@/lib/model/peringatan';

export type KodeMetodePrakiraan = 'naif' | 'moving_average' | 'damped_holt';

export const LABEL_METODE_PRAKIRAAN: Record<KodeMetodePrakiraan, string> = {
  naif: 'Naif (Harga Terakhir)',
  moving_average: 'Rata-rata Bergerak (5 Hari Kerja)',
  damped_holt: 'Exponential Smoothing Tren Teredam (Holt)',
};

export interface EvaluasiSatuMetode {
  kode: KodeMetodePrakiraan;
  nama: string;
  mape: number;
  p10Relatif: number;
  p90Relatif: number;
  jumlahEvaluasi: number;
}

export interface HasilUjiBergulir {
  horizon: 7 | 14;
  metodeTerpilih: KodeMetodePrakiraan;
  namaMetodeTerpilih: string;
  mapeTerpilih: number;
  mapeNaif: number;
  lebihBaikDariNaif: boolean;
  p10Relatif: number;
  p90Relatif: number;
  jumlahEvaluasi: number;
  perbandingan: EvaluasiSatuMetode[];
}

const MS_PER_HARI = 86_400_000;

/**
 * Menambahkan sejumlah hari kerja (Senin–Jumat) dari tanggal ISO YYYY-MM-DD (UTC).
 */
export function tambahHariKerja(isoTanggal: string, langkah: number): string {
  let ms = parseIsoUtcMs(isoTanggal);
  let sisa = langkah;
  while (sisa > 0) {
    ms += MS_PER_HARI;
    const hari = new Date(ms).getUTCDay();
    if (hari !== 0 && hari !== 6) {
      sisa -= 1;
    }
  }
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Persentil empiris dengan interpolasi linear (p dalam rentang 0..100).
 */
export function hitungPersentil(nilai: number[], p: number): number {
  if (nilai.length === 0) return 0;
  const urut = [...nilai].sort((a, b) => a - b);
  if (urut.length === 1) return urut[0] ?? 0;

  const idx = (p / 100) * (urut.length - 1);
  const bawah = Math.floor(idx);
  const atas = Math.ceil(idx);
  const frac = idx - bawah;
  const vBawah = urut[bawah] ?? 0;
  const vAtas = urut[atas] ?? vBawah;
  return vBawah + frac * (vAtas - vBawah);
}

function bulatkanDuaDesimal(val: number): number {
  return Math.round(val * 100) / 100;
}

/**
 * Metode 1: Naif — mengulang harga pengamatan terakhir.
 */
export function ramalNaif(hargaUrut: number[], horizon: number): number[] {
  const terakhir = hargaUrut[hargaUrut.length - 1] ?? 0;
  return Array.from({ length: horizon }, () => Math.max(100, Math.round(terakhir)));
}

/**
 * Metode 2: Rata-rata Bergerak (Moving Average) — rata-rata 5 pengamatan terakhir.
 */
export function ramalRataRataBergerak(
  hargaUrut: number[],
  horizon: number,
  jendela = 5,
): number[] {
  if (hargaUrut.length === 0) return Array.from({ length: horizon }, () => 0);
  const potongan = hargaUrut.slice(-Math.min(jendela, hargaUrut.length));
  const rata = potongan.reduce((acc, v) => acc + v, 0) / potongan.length;
  return Array.from({ length: horizon }, () => Math.max(100, Math.round(rata)));
}

/**
 * Metode 3: Holt's Exponential Smoothing dengan Tren Teredam (Damped Trend).
 * Parameter tetap standar: alpha = 0.4, beta = 0.2, phi = 0.85.
 */
export function ramalDampedHolt(
  hargaUrut: number[],
  horizon: number,
  alpha = 0.4,
  beta = 0.2,
  phi = 0.85,
): number[] {
  if (hargaUrut.length === 0) return Array.from({ length: horizon }, () => 0);
  if (hargaUrut.length === 1) {
    const val = Math.max(100, Math.round(hargaUrut[0] ?? 0));
    return Array.from({ length: horizon }, () => val);
  }

  let level = hargaUrut[0] ?? 0;
  let tren = (hargaUrut[1] ?? level) - level;

  for (let i = 1; i < hargaUrut.length; i++) {
    const aktual = hargaUrut[i] ?? level;
    const prevLevel = level;
    const prevTren = tren;
    level = alpha * aktual + (1 - alpha) * (prevLevel + phi * prevTren);
    tren = beta * (level - prevLevel) + (1 - beta) * phi * prevTren;
  }

  const hasil: number[] = [];
  let jumlahPhi = 0;
  let phiPangkat = 1;
  for (let h = 1; h <= horizon; h++) {
    phiPangkat *= phi;
    jumlahPhi += phiPangkat;
    const prediksi = level + jumlahPhi * tren;
    hasil.push(Math.max(100, Math.round(prediksi)));
  }
  return hasil;
}

export function jalankanMetode(
  kode: KodeMetodePrakiraan,
  hargaUrut: number[],
  horizon: number,
): number[] {
  if (kode === 'naif') return ramalNaif(hargaUrut, horizon);
  if (kode === 'moving_average') return ramalRataRataBergerak(hargaUrut, horizon);
  return ramalDampedHolt(hargaUrut, horizon);
}

/**
 * Uji bergulir (rolling-origin backtest) lintas semua provinsi pada satu komoditas & horizon.
 * Untuk setiap tanggal origin T, metode HANYA menerima data <= T (bebas kebocoran masa depan).
 */
export function ujiBergulirKomoditas(
  semuaDeretProvinsi: Record<string, TitikHarga[]>,
  horizon: 7 | 14,
  minRiwayat = 25,
  langkahOrigin = 3,
): HasilUjiBergulir {
  const daftarMetode: KodeMetodePrakiraan[] = ['naif', 'moving_average', 'damped_holt'];
  const apePerMetode: Record<KodeMetodePrakiraan, number[]> = {
    naif: [],
    moving_average: [],
    damped_holt: [],
  };
  const galatRelatifPerMetode: Record<KodeMetodePrakiraan, number[]> = {
    naif: [],
    moving_average: [],
    damped_holt: [],
  };

  for (const deretMentah of Object.values(semuaDeretProvinsi)) {
    const deret = deretMentah
      .filter((t) => Number.isFinite(t.harga) && t.harga > 0)
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal));

    if (deret.length < minRiwayat + horizon) continue;

    const petaHarga = new Map(deret.map((d) => [d.tanggal, d.harga]));
    const batasOrigin = deret.length - horizon;

    for (let originIdx = minRiwayat - 1; originIdx < batasOrigin; originIdx += langkahOrigin) {
      const originTanggal = deret[originIdx]?.tanggal;
      if (!originTanggal) continue;

      // Potong tegas hanya <= originIdx agar tidak ada data masa depan yang masuk ke model
      const riwayatHarga = deret.slice(0, originIdx + 1).map((d) => d.harga);
      const tanggalTarget: string[] = [];
      for (let h = 1; h <= horizon; h++) {
        tanggalTarget.push(tambahHariKerja(originTanggal, h));
      }

      for (const kode of daftarMetode) {
        const prediksi = jalankanMetode(kode, riwayatHarga, horizon);
        for (let h = 0; h < horizon; h++) {
          const tgl = tanggalTarget[h];
          const pred = prediksi[h];
          if (!tgl || !pred || pred <= 0) continue;

          const aktual = petaHarga.get(tgl);
          if (aktual === undefined || aktual <= 0) continue;

          const ape = (Math.abs(aktual - pred) / aktual) * 100;
          const relErr = (aktual - pred) / pred;
          apePerMetode[kode].push(ape);
          galatRelatifPerMetode[kode].push(relErr);
        }
      }
    }
  }

  const perbandingan: EvaluasiSatuMetode[] = daftarMetode.map((kode) => {
    const daftarApe = apePerMetode[kode];
    const daftarRel = galatRelatifPerMetode[kode];
    const mape =
      daftarApe.length > 0
        ? bulatkanDuaDesimal(daftarApe.reduce((s, v) => s + v, 0) / daftarApe.length)
        : 0;
    return {
      kode,
      nama: LABEL_METODE_PRAKIRAAN[kode],
      mape,
      p10Relatif: hitungPersentil(daftarRel, 10),
      p90Relatif: hitungPersentil(daftarRel, 90),
      jumlahEvaluasi: daftarApe.length,
    };
  });

  // Pilih MAPE terendah; bila seri, pilih metode yang lebih sederhana (urutan naif -> moving_average -> damped_holt)
  const terbaik = perbandingan.reduce((best, item) =>
    item.mape < best.mape ? item : best,
  );
  const evalNaif = perbandingan.find((m) => m.kode === 'naif') ?? terbaik;

  return {
    horizon,
    metodeTerpilih: terbaik.kode,
    namaMetodeTerpilih: terbaik.nama,
    mapeTerpilih: terbaik.mape,
    mapeNaif: evalNaif.mape,
    lebihBaikDariNaif: terbaik.kode !== 'naif' && terbaik.mape < evalNaif.mape,
    p10Relatif: terbaik.p10Relatif,
    p90Relatif: terbaik.p90Relatif,
    jumlahEvaluasi: terbaik.jumlahEvaluasi,
    perbandingan,
  };
}

/**
 * Menghasilkan objek Prakiraan (kontrak lib/types.ts) pada tanggalAcuan dengan HANYA memakai data <= tanggalAcuan.
 */
export function buatPrakiraanDariDeret(
  deret: TitikHarga[],
  tanggalAcuan: string,
  horizon: 7 | 14,
  evaluasi: HasilUjiBergulir,
): Prakiraan {
  const sampaiT = deret
    .filter((t) => t.tanggal <= tanggalAcuan && Number.isFinite(t.harga) && t.harga > 0)
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));

  const labelMetode = evaluasi.lebihBaikDariNaif
    ? evaluasi.namaMetodeTerpilih
    : `${evaluasi.namaMetodeTerpilih} (metode naif paling baik di uji bergulir)`;

  if (sampaiT.length === 0) {
    return {
      horizon,
      metode: labelMetode,
      mape: evaluasi.mapeTerpilih,
      mapeNaif: evaluasi.mapeNaif,
      titik: [],
    };
  }

  const hargaUrut = sampaiT.map((d) => d.harga);
  const prediksi = jalankanMetode(evaluasi.metodeTerpilih, hargaUrut, horizon);
  const titik = prediksi.map((hargaPred, idx) => {
    const tanggal = tambahHariKerja(tanggalAcuan, idx + 1);
    const bawah = Math.max(0, Math.round(hargaPred * (1 + evaluasi.p10Relatif)));
    const atas = Math.max(bawah, Math.round(hargaPred * (1 + evaluasi.p90Relatif)));
    return {
      tanggal,
      harga: hargaPred,
      bawah,
      atas,
    };
  });

  return {
    horizon,
    metode: labelMetode,
    mape: evaluasi.mapeTerpilih,
    mapeNaif: evaluasi.mapeNaif,
    titik,
  };
}
