import type {
  HasilSimulasi,
  JenisTindakan,
  Komoditas,
  Prakiraan,
  RingkasanProvinsi,
  Risiko,
  Skenario,
  TitikHarga,
} from '@/lib/types';
import { getDeret, getRingkasan, simulasikan } from '@/lib/data';

export const TANGGAL_HISTORIS_CONTOH: string[] = [
  '2026-11-27',
  '2026-11-30',
  '2026-12-01',
  '2026-12-02',
  '2026-12-03',
  '2026-12-04',
  '2026-12-07',
  '2026-12-08',
];

// Koordinat geografis ibu kota / pusat provinsi (lat, lon) untuk jarak haversine ilustratif
export const KOORDINAT_PROVINSI: Record<string, [number, number]> = {
  '12': [3.5952, 98.6722], // Sumatera Utara
  '31': [-6.2088, 106.8456], // DKI Jakarta
  '32': [-6.9175, 107.6191], // Jawa Barat
  '33': [-6.9667, 110.4167], // Jawa Tengah
  '35': [-7.2575, 112.7521], // Jawa Timur
  '51': [-8.65, 115.2167], // Bali
  '61': [-0.0263, 109.3425], // Kalimantan Barat
  '73': [-5.1477, 119.4327], // Sulawesi Selatan
  '95': [-4.0833, 138.95], // Papua Pegunungan
};

// Asumsi konsumsi periode 14 hari per provinsi (ton) — berlabel ASUMSI hingga data resmi tersedia di B2
const ASUMSI_KONSUMSI_TON: Record<Komoditas, number> = {
  beras: 4500,
  daging_ayam: 650,
  daging_sapi: 280,
  telur_ayam: 540,
  bawang_merah: 320,
  bawang_putih: 260,
  cabai_merah: 240,
  cabai_rawit: 210,
  minyak_goreng: 980,
  gula_pasir: 720,
};

function hitungHaversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function klasifikasiRisiko(selisihPersen: number): Risiko {
  if (selisihPersen >= 10) return 'siaga';
  if (selisihPersen >= 5) return 'waspada';
  return 'normal';
}

/**
 * Menghitung ringkasan provinsi pada tanggal historis T dengan HANYA memakai data <= T
 * (tidak membocorkan data masa depan ke tampilan Mesin Waktu).
 */
export function getRingkasanPadaTanggal(
  komoditas: Komoditas,
  tanggal: string,
): RingkasanProvinsi[] {
  const dasar = getRingkasan(komoditas, tanggal);
  const tanggalAkhir = TANGGAL_HISTORIS_CONTOH[TANGGAL_HISTORIS_CONTOH.length - 1];
  if (tanggal === tanggalAkhir) {
    return dasar;
  }

  return dasar.map((prov) => {
    if (prov.harga === null || prov.risiko === 'tanpa_data') {
      return prov;
    }

    const deret = getDeret(prov.provinsiId, komoditas);
    const sampaiT = deret.filter((d) => d.tanggal <= tanggal);
    const titikT = sampaiT[sampaiT.length - 1];
    if (!titikT) {
      return {
        ...prov,
        harga: null,
        tanggal: null,
        perubahan7h: null,
        selisihMedian30h: null,
        risiko: 'tanpa_data',
        alasan: ['[CONTOH] Data tidak tersedia pada tanggal ini'],
      };
    }

    // Basis median 30 hari contoh diturunkan dari harga awal deret agar selisih berubah realistis mengikuti slider
    const titikAwal = deret[0] ?? titikT;
    const medianBasis = Math.round(titikAwal.harga * 0.99);
    const selisihMedian30h = Number(
      (((titikT.harga - medianBasis) / medianBasis) * 100).toFixed(1),
    );
    const indeksSebelum = Math.max(0, sampaiT.length - 5);
    const hargaSebelum = sampaiT[indeksSebelum]?.harga ?? titikT.harga;
    const perubahan7h = Number(
      (((titikT.harga - hargaSebelum) / hargaSebelum) * 100).toFixed(1),
    );
    const risiko = klasifikasiRisiko(selisihMedian30h);

    const alasan =
      risiko === 'siaga'
        ? [`[CONTOH] Pada ${tanggal}, selisih median 30H ${selisihMedian30h >= 0 ? '+' : ''}${selisihMedian30h.toFixed(1).replace('.', ',')}% (>= 10%)`]
        : risiko === 'waspada'
          ? [`[CONTOH] Pada ${tanggal}, selisih median 30H ${selisihMedian30h >= 0 ? '+' : ''}${selisihMedian30h.toFixed(1).replace('.', ',')}% (>= 5%)`]
          : [`[CONTOH] Pada ${tanggal}, harga berada dalam rentang normal terhadap median`];

    return {
      ...prov,
      harga: titikT.harga,
      tanggal: titikT.tanggal,
      perubahan7h,
      selisihMedian30h,
      risiko,
      alasan,
    };
  });
}

/**
 * Prakiraan pada tanggal T memakai HANYA data historis <= T, plus mengembalikan
 * data aktual setelah T secara terpisah agar tombol "Tampilkan yang sebenarnya terjadi" jujur.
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
  const deretSampaiT = deretPenuh.filter((d) => d.tanggal <= tanggal);
  const aktualSetelahT = deretPenuh.filter((d) => d.tanggal > tanggal);

  const terakhir = deretSampaiT[deretSampaiT.length - 1];
  const sebelum = deretSampaiT[Math.max(0, deretSampaiT.length - 3)];
  const dasarHarga = terakhir?.harga ?? 0;

  // Tren sederhana teredam hanya dari titik <= T (CONTOH hingga B1 aktif)
  const trenHarian =
    terakhir && sebelum && deretSampaiT.length >= 2
      ? Math.max(-0.01, Math.min(0.012, (terakhir.harga - sebelum.harga) / (sebelum.harga * 3)))
      : 0.003;

  const titik = Array.from({ length: horizon }, (_, idx) => {
    const tgl = new Date(`${tanggal}T00:00:00Z`);
    tgl.setUTCDate(tgl.getUTCDate() + idx + 1);
    const damped = Math.pow(0.88, idx + 1);
    const harga = Math.round((dasarHarga * (1 + trenHarian * (idx + 1) * damped)) / 50) * 50;
    const lebar = Math.round(dasarHarga * (0.02 + 0.004 * (idx + 1)));
    return {
      tanggal: tgl.toISOString().slice(0, 10),
      harga,
      bawah: Math.max(0, harga - lebar),
      atas: harga + lebar,
    };
  });

  return {
    deretSampaiT,
    aktualSetelahT,
    prakiraan: {
      horizon,
      metode: 'Contoh Fixture Jalur A (uji rolling-origin di Jalur B1)',
      mape: 0,
      mapeNaif: 0,
      titik,
    },
  };
}

/**
 * Wrapper simulator sementara Jalur A sesuai rumus PRD 5.3 (model ilustratif berlabel SIMULASI & ASUMSI).
 * Tetap memanggil kontrak `simulasikan(skenario)` lalu melengkapi sensitivitas parameter pengguna
 * hingga Jalur B2 mengganti implementasi murni `simulasikan()`.
 */
export function jalankanSimulasiIlustratif(
  skenario: Skenario,
  konsumsiPeriodeTon?: number,
): HasilSimulasi {
  // Panggil kontrak Jalur B agar terhubung secara tipe
  void simulasikan(skenario);

  if (skenario.jenis === 'tanpa_tindakan' || skenario.volumeTon <= 0) {
    return {
      perubahanHargaPersen: { rendah: 0, tengah: 0, tinggi: 0 },
      biayaRupiah: 0,
      jarakKm: 0,
      waktuHari: 0,
      asumsi: ['[SIMULASI] Tanpa intervensi tambahan pada periode ini.'],
      risiko: ['[ASUMSI] Tekanan kenaikan harga berpotensi berlanjut bila pasokan tetap ketat.'],
    };
  }

  if (skenario.jenis === 'sphp' && skenario.komoditas !== 'beras') {
    return {
      perubahanHargaPersen: null,
      biayaRupiah: null,
      jarakKm: null,
      waktuHari: null,
      asumsi: ['SPHP hanya tersedia untuk komoditas beras sesuai ketentuan PRD.'],
      risiko: ['Instrumen tidak berlaku untuk komoditas hortikultura.'],
    };
  }

  const konsumsi = Math.max(10, konsumsiPeriodeTon ?? ASUMSI_KONSUMSI_TON[skenario.komoditas]);
  const volumeEfektif = Math.min(Math.max(0, skenario.volumeTon), konsumsi);

  // Rumus PRD 5.3: perubahan_harga_% = -(tambahan_pasokan / konsumsi_periode) / |elastisitas| * 100
  const rasio = volumeEfektif / konsumsi;
  const eRendah = Math.max(0.1, Math.abs(skenario.elastisitas.rendah));
  const eTengah = Math.max(0.1, Math.abs(skenario.elastisitas.tengah));
  const eTinggi = Math.max(0.1, Math.abs(skenario.elastisitas.tinggi));

  // Elastisitas absolut besar -> dampak penurunan lebih kecil (rendah); elastisitas absolut kecil -> dampak lebih besar (tinggi)
  const perubahanTinggi = Number(Math.max(-35, -(rasio / eRendah) * 100).toFixed(1));
  const perubahanTengah = Number(Math.max(-35, -(rasio / eTengah) * 100).toFixed(1));
  const perubahanRendah = Number(Math.max(-35, -(rasio / eTinggi) * 100).toFixed(1));

  let jarakKm: number | null = null;
  let biayaRupiah = 0;
  let waktuHari = 2;

  if (skenario.jenis === 'fdp' && skenario.asalProvinsiId) {
    const asal = KOORDINAT_PROVINSI[skenario.asalProvinsiId] ?? [-7.2575, 112.7521];
    const tujuan = KOORDINAT_PROVINSI[skenario.provinsiId] ?? [-6.2088, 106.8456];
    jarakKm = hitungHaversineKm(asal[0], asal[1], tujuan[0], tujuan[1]);
    biayaRupiah = Math.round(volumeEfektif * jarakKm * skenario.tarifPerTonKm);
    waktuHari = Math.max(1, Math.min(7, Math.ceil(jarakKm / 350)));
  } else if (skenario.jenis === 'gpm') {
    biayaRupiah = Math.round(volumeEfektif * 1_250_000);
    waktuHari = 1;
  } else {
    // SPHP beras
    biayaRupiah = Math.round(volumeEfektif * 950_000);
    waktuHari = 2;
  }

  return {
    perubahanHargaPersen: {
      rendah: perubahanRendah,
      tengah: perubahanTengah,
      tinggi: perubahanTinggi,
    },
    biayaRupiah,
    jarakKm,
    waktuHari,
    asumsi: [
      `[ASUMSI] Konsumsi periode 14 hari: ${konsumsi.toLocaleString('id-ID')} ton`,
      `[ASUMSI] Elastisitas rentang: ${skenario.elastisitas.rendah} / ${skenario.elastisitas.tengah} / ${skenario.elastisitas.tinggi}`,
      skenario.jenis === 'fdp'
        ? `[ASUMSI] Jarak ${jarakKm} km adalah garis lurus (haversine), tarif Rp ${skenario.tarifPerTonKm.toLocaleString('id-ID')}/ton/km`
        : '[ASUMSI] Biaya operasional estimasi ilustratif (bukan tarif resmi)',
    ],
    risiko: [
      skenario.jenis === 'fdp'
        ? 'Keterlambatan kapal/truk dan cuaca dapat menunda penurunan harga di pasar tujuan.'
        : 'Serapan pasar tradisional dapat berbeda dari model elastisitas sederhana.',
    ],
  };
}

export function getKonsumsiDefaultTon(komoditas: Komoditas): number {
  return ASUMSI_KONSUMSI_TON[komoditas];
}

export function getKandidatAsalFdp(
  komoditas: Komoditas,
  tujuanProvinsiId: string,
  ringkasan: RingkasanProvinsi[],
): RingkasanProvinsi[] {
  return ringkasan
    .filter(
      (p) =>
        p.provinsiId !== tujuanProvinsiId &&
        p.harga !== null &&
        p.risiko === 'normal' &&
        p.komoditas === komoditas,
    )
    .sort((a, b) => (a.harga ?? Infinity) - (b.harga ?? Infinity));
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
