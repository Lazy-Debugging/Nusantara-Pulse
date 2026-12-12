import type {
  CatatanKeputusan,
  HasilSimulasi,
  Komoditas,
  Prakiraan,
  RingkasanProvinsi,
  Skenario,
  StatusData,
  TitikHarga,
} from '@/lib/types';

/**
 * Seluruh data pada file ini adalah data contoh (CONTOH) untuk tahap fondasi (Prompt 0).
 * Pada Jalur B1 & B2, data contoh ini akan diganti dengan pembacaan snapshot PIHPS asli
 * dan model statistik yang teruji.
 */
export const STATUS_FIXTURE: StatusData = 'CONTOH';
export const TANGGAL_FIXTURE = '2026-12-08';

export const FIXTURE_RINGKASAN: Partial<Record<Komoditas, RingkasanProvinsi[]>> = {
  beras: [
    {
      provinsiId: '12',
      nama: 'Sumatera Utara',
      komoditas: 'beras',
      harga: 15200,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 2.7,
      selisihMedian30h: 5.6,
      risiko: 'waspada',
      alasan: ['[CONTOH] Selisih terhadap median 30 hari: +5,6% (ambang waspada >= 5%)'],
    },
    {
      provinsiId: '31',
      nama: 'DKI Jakarta',
      komoditas: 'beras',
      harga: 15600,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 1.3,
      selisihMedian30h: 2.6,
      risiko: 'normal',
      alasan: ['[CONTOH] Selisih terhadap median 30 hari masih di bawah ambang 5%'],
    },
    {
      provinsiId: '32',
      nama: 'Jawa Barat',
      komoditas: 'beras',
      harga: 14800,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 0.7,
      selisihMedian30h: 1.4,
      risiko: 'normal',
      alasan: ['[CONTOH] Harga relatif stabil terhadap median 30 hari'],
    },
    {
      provinsiId: '33',
      nama: 'Jawa Tengah',
      komoditas: 'beras',
      harga: 14300,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: -0.7,
      selisihMedian30h: -1.4,
      risiko: 'normal',
      alasan: ['[CONTOH] Harga berada sedikit di bawah median 30 hari'],
    },
    {
      provinsiId: '35',
      nama: 'Jawa Timur',
      komoditas: 'beras',
      harga: 14100,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: -1.4,
      selisihMedian30h: -2.1,
      risiko: 'normal',
      alasan: ['[CONTOH] Harga lebih rendah dari median 30 hari'],
    },
    {
      provinsiId: '51',
      nama: 'Bali',
      komoditas: 'beras',
      harga: 15900,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 4.6,
      selisihMedian30h: 7.4,
      risiko: 'waspada',
      alasan: ['[CONTOH] Selisih terhadap median 30 hari: +7,4% (ambang waspada >= 5%)'],
    },
    {
      provinsiId: '61',
      nama: 'Kalimantan Barat',
      komoditas: 'beras',
      harga: 16800,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 6.3,
      selisihMedian30h: 11.3,
      risiko: 'siaga',
      alasan: ['[CONTOH] Selisih terhadap median 30 hari: +11,3% (ambang siaga >= 10%)'],
    },
    {
      provinsiId: '73',
      nama: 'Sulawesi Selatan',
      komoditas: 'beras',
      harga: 13900,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: -0.5,
      selisihMedian30h: -1.8,
      risiko: 'normal',
      alasan: ['[CONTOH] Harga di bawah rata-rata antarprovinsi contoh'],
    },
    {
      provinsiId: '95',
      nama: 'Papua Pegunungan',
      komoditas: 'beras',
      harga: null,
      tanggal: null,
      perubahan7h: null,
      selisihMedian30h: null,
      risiko: 'tanpa_data',
      alasan: ['[CONTOH] Data tidak tersedia pada cakupan contoh'],
    },
  ],
  cabai_merah: [
    {
      provinsiId: '12',
      nama: 'Sumatera Utara',
      komoditas: 'cabai_merah',
      harga: 44500,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 8.5,
      selisihMedian30h: 11.3,
      risiko: 'siaga',
      alasan: ['[CONTOH] Selisih terhadap median 30 hari: +11,3% (ambang siaga >= 10%)'],
    },
    {
      provinsiId: '31',
      nama: 'DKI Jakarta',
      komoditas: 'cabai_merah',
      harga: 58200,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 9.8,
      selisihMedian30h: 14.1,
      risiko: 'siaga',
      alasan: ['[CONTOH] Selisih terhadap median 30 hari: +14,1% (ambang siaga >= 10%)'],
    },
    {
      provinsiId: '32',
      nama: 'Jawa Barat',
      komoditas: 'cabai_merah',
      harga: 49800,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 4.2,
      selisihMedian30h: 6.4,
      risiko: 'waspada',
      alasan: ['[CONTOH] Selisih terhadap median 30 hari: +6,4% (ambang waspada >= 5%)'],
    },
    {
      provinsiId: '33',
      nama: 'Jawa Tengah',
      komoditas: 'cabai_merah',
      harga: 41200,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 1.5,
      selisihMedian30h: 2.5,
      risiko: 'normal',
      alasan: ['[CONTOH] Harga dalam rentang normal terhadap median 30 hari'],
    },
    {
      provinsiId: '35',
      nama: 'Jawa Timur',
      komoditas: 'cabai_merah',
      harga: 38900,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: -3.2,
      selisihMedian30h: -4.0,
      risiko: 'normal',
      alasan: ['[CONTOH] Harga relatif lebih rendah dibanding provinsi lain'],
    },
    {
      provinsiId: '51',
      nama: 'Bali',
      komoditas: 'cabai_merah',
      harga: 46700,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 5.4,
      selisihMedian30h: 7.1,
      risiko: 'waspada',
      alasan: ['[CONTOH] Selisih terhadap median 30 hari: +7,1% (ambang waspada >= 5%)'],
    },
    {
      provinsiId: '61',
      nama: 'Kalimantan Barat',
      komoditas: 'cabai_merah',
      harga: 63500,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 11.4,
      selisihMedian30h: 16.5,
      risiko: 'siaga',
      alasan: ['[CONTOH] Selisih terhadap median 30 hari: +16,5% (ambang siaga >= 10%)'],
    },
    {
      provinsiId: '73',
      nama: 'Sulawesi Selatan',
      komoditas: 'cabai_merah',
      harga: 36400,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: -1.6,
      selisihMedian30h: -2.9,
      risiko: 'normal',
      alasan: ['[CONTOH] Harga stabil di bawah median 30 hari'],
    },
    {
      provinsiId: '95',
      nama: 'Papua Pegunungan',
      komoditas: 'cabai_merah',
      harga: null,
      tanggal: null,
      perubahan7h: null,
      selisihMedian30h: null,
      risiko: 'tanpa_data',
      alasan: ['[CONTOH] Data tidak tersedia pada cakupan contoh'],
    },
  ],
  bawang_merah: [
    {
      provinsiId: '12',
      nama: 'Sumatera Utara',
      komoditas: 'bawang_merah',
      harga: 37800,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 2.2,
      selisihMedian30h: 3.6,
      risiko: 'normal',
      alasan: ['[CONTOH] Selisih terhadap median 30 hari masih di bawah 5%'],
    },
    {
      provinsiId: '31',
      nama: 'DKI Jakarta',
      komoditas: 'bawang_merah',
      harga: 42500,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 5.0,
      selisihMedian30h: 7.6,
      risiko: 'waspada',
      alasan: ['[CONTOH] Selisih terhadap median 30 hari: +7,6% (ambang waspada >= 5%)'],
    },
    {
      provinsiId: '32',
      nama: 'Jawa Barat',
      komoditas: 'bawang_merah',
      harga: 39200,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 3.1,
      selisihMedian30h: 4.5,
      risiko: 'normal',
      alasan: ['[CONTOH] Harga dalam batas normal terhadap median 30 hari'],
    },
    {
      provinsiId: '33',
      nama: 'Jawa Tengah',
      komoditas: 'bawang_merah',
      harga: 34100,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: -1.2,
      selisihMedian30h: -2.6,
      risiko: 'normal',
      alasan: ['[CONTOH] Harga berada di bawah median 30 hari'],
    },
    {
      provinsiId: '35',
      nama: 'Jawa Timur',
      komoditas: 'bawang_merah',
      harga: 33600,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: -2.0,
      selisihMedian30h: -3.2,
      risiko: 'normal',
      alasan: ['[CONTOH] Harga stabil dan lebih rendah dari rata-rata contoh'],
    },
    {
      provinsiId: '51',
      nama: 'Bali',
      komoditas: 'bawang_merah',
      harga: 40800,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 6.0,
      selisihMedian30h: 8.8,
      risiko: 'waspada',
      alasan: ['[CONTOH] Selisih terhadap median 30 hari: +8,8% (ambang waspada >= 5%)'],
    },
    {
      provinsiId: '61',
      nama: 'Kalimantan Barat',
      komoditas: 'bawang_merah',
      harga: 46900,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 7.8,
      selisihMedian30h: 12.2,
      risiko: 'siaga',
      alasan: ['[CONTOH] Selisih terhadap median 30 hari: +12,2% (ambang siaga >= 10%)'],
    },
    {
      provinsiId: '73',
      nama: 'Sulawesi Selatan',
      komoditas: 'bawang_merah',
      harga: 35200,
      tanggal: TANGGAL_FIXTURE,
      perubahan7h: 0.9,
      selisihMedian30h: 1.1,
      risiko: 'normal',
      alasan: ['[CONTOH] Harga stabil di sekitar median 30 hari'],
    },
    {
      provinsiId: '95',
      nama: 'Papua Pegunungan',
      komoditas: 'bawang_merah',
      harga: null,
      tanggal: null,
      perubahan7h: null,
      selisihMedian30h: null,
      risiko: 'tanpa_data',
      alasan: ['[CONTOH] Data tidak tersedia pada cakupan contoh'],
    },
  ],
};

export function buatDeretFixture(hargaAkhir: number | null): TitikHarga[] {
  if (hargaAkhir === null) return [];
  const tanggalList = [
    '2026-11-27',
    '2026-11-30',
    '2026-12-01',
    '2026-12-02',
    '2026-12-03',
    '2026-12-04',
    '2026-12-07',
    '2026-12-08',
  ];
  const faktor = [0.91, 0.92, 0.94, 0.95, 0.96, 0.98, 0.99, 1.0];
  return tanggalList.map((tanggal, idx) => ({
    tanggal,
    harga: Math.round((hargaAkhir * (faktor[idx] ?? 1)) / 50) * 50,
  }));
}

export function buatPrakiraanFixture(
  hargaAkhir: number | null,
  horizon: 7 | 14,
): Prakiraan {
  const dasar = hargaAkhir ?? 0;
  const titik = Array.from({ length: horizon }, (_, idx) => {
    const tgl = new Date(`${TANGGAL_FIXTURE}T00:00:00Z`);
    tgl.setUTCDate(tgl.getUTCDate() + idx + 1);
    const harga = Math.round(dasar * (1 + 0.004 * (idx + 1)));
    const lebar = Math.round(dasar * (0.02 + 0.005 * (idx + 1)));
    return {
      tanggal: tgl.toISOString().slice(0, 10),
      harga,
      bawah: Math.max(0, harga - lebar),
      atas: harga + lebar,
    };
  });

  return {
    horizon,
    metode: 'Contoh Fixture (belum hasil uji rolling-origin)',
    mape: 0,
    mapeNaif: 0,
    titik,
  };
}

export function buatSimulasiFixture(skenario: Skenario): HasilSimulasi {
  if (skenario.jenis === 'tanpa_tindakan' || skenario.volumeTon <= 0) {
    return {
      perubahanHargaPersen: { rendah: 0, tengah: 0, tinggi: 0 },
      biayaRupiah: 0,
      jarakKm: 0,
      waktuHari: 0,
      asumsi: ['[CONTOH] Tanpa intervensi tambahan pada tahap fondasi'],
      risiko: ['[CONTOH] Tekanan harga berlanjut bila pasokan tidak bertambah'],
    };
  }

  return {
    perubahanHargaPersen: { rendah: -2.1, tengah: -3.8, tinggi: -5.4 },
    biayaRupiah: skenario.jenis === 'fdp' ? 42_000_000 : 18_500_000,
    jarakKm: skenario.jenis === 'fdp' ? 780 : null,
    waktuHari: skenario.jenis === 'fdp' ? 3 : 2,
    asumsi: [
      '[CONTOH] Angka simulasi masih berupa fixture tahap Prompt 0',
      '[ASUMSI] Elastisitas dan konsumsi akan dihitung di Jalur B2',
    ],
    risiko: ['[CONTOH] Keterlambatan distribusi dapat mengurangi dampak penurunan harga'],
  };
}

export const FIXTURE_CATATAN_KEPUTUSAN: CatatanKeputusan[] = [
  {
    id: 'contoh-001',
    skenario: {
      jenis: 'fdp',
      provinsiId: '61',
      komoditas: 'cabai_merah',
      tanggal: TANGGAL_FIXTURE,
      volumeTon: 12,
      asalProvinsiId: '35',
      elastisitas: { rendah: -0.3, tengah: -0.5, tinggi: -0.7 },
      tarifPerTonKm: 1800,
    },
    hasil: {
      perubahanHargaPersen: { rendah: -2.1, tengah: -3.8, tinggi: -5.4 },
      biayaRupiah: 42_000_000,
      jarakKm: 780,
      waktuHari: 3,
      asumsi: ['[CONTOH] Data fixture untuk demonstrasi struktur kontrak tipe'],
      risiko: ['[CONTOH] Cuaca jalur laut memengaruhi waktu tiba'],
    },
    hasilAktualPersen: null,
    alasan: '[CONTOH] Harga cabai merah di Kalimantan Barat melewati ambang siaga (+16,5% vs median 30 hari).',
    status: 'ditinjau',
    label: 'CONTOH',
    dibuatPada: '2026-12-08T09:30:00+07:00',
    riwayat: [
      {
        waktu: '2026-12-08T09:30:00+07:00',
        status: 'ditinjau',
        catatan: '[CONTOH] Peringatan siaga ditandai untuk tinjauan awal.',
      },
    ],
  },
];
