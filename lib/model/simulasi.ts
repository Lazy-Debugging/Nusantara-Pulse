import type {
  HasilSimulasi,
  Komoditas,
  RingkasanProvinsi,
  Skenario,
  TitikHarga,
} from '@/lib/types';

/**
 * Koordinat ibu kota / titik tengah 38 provinsi Indonesia (lintang, bujur)
 * untuk perhitungan jarak garis lurus (Haversine).
 * Bukan jarak jalur darat atau rute pelayaran sebenarnya.
 */
export const KOORDINAT_38_PROVINSI: Record<string, [number, number]> = {
  '11': [5.5483, 95.3238], // Aceh
  '12': [3.5952, 98.6722], // Sumatera Utara
  '13': [-0.9471, 100.4172], // Sumatera Barat
  '14': [0.5071, 101.4478], // Riau
  '15': [-1.6101, 103.6131], // Jambi
  '16': [-2.9761, 104.7754], // Sumatera Selatan
  '17': [-3.7928, 102.2608], // Bengkulu
  '18': [-5.4292, 105.261], // Lampung
  '19': [-2.1316, 106.1169], // Kepulauan Bangka Belitung
  '21': [0.9168, 104.4433], // Kepulauan Riau
  '31': [-6.2088, 106.8456], // DKI Jakarta
  '32': [-6.9175, 107.6191], // Jawa Barat
  '33': [-6.9667, 110.4167], // Jawa Tengah
  '34': [-7.7956, 110.3695], // Daerah Istimewa Yogyakarta
  '35': [-7.2575, 112.7521], // Jawa Timur
  '36': [-6.12, 106.1503], // Banten
  '51': [-8.65, 115.2167], // Bali
  '52': [-8.5833, 116.1167], // Nusa Tenggara Barat
  '53': [-10.1772, 123.607], // Nusa Tenggara Timur
  '61': [-0.0263, 109.3425], // Kalimantan Barat
  '62': [-2.2136, 113.9108], // Kalimantan Tengah
  '63': [-3.3194, 114.5908], // Kalimantan Selatan
  '64': [-0.5022, 117.1536], // Kalimantan Timur
  '65': [2.8375, 117.3653], // Kalimantan Utara
  '71': [1.4748, 124.8421], // Sulawesi Utara
  '72': [-0.8917, 119.8707], // Sulawesi Tengah
  '73': [-5.1477, 119.4327], // Sulawesi Selatan
  '74': [-3.9985, 122.513], // Sulawesi Tenggara
  '75': [0.5435, 123.0568], // Gorontalo
  '76': [-2.6775, 118.887], // Sulawesi Barat
  '81': [-3.6954, 128.1814], // Maluku
  '82': [0.7893, 127.3634], // Maluku Utara
  '91': [-2.5916, 140.669], // Papua
  '92': [-0.8615, 134.062], // Papua Barat
  '93': [-8.4932, 140.4018], // Papua Selatan
  '94': [-3.3667, 135.496], // Papua Tengah
  '95': [-4.0833, 138.95], // Papua Pegunungan
  '96': [-0.8762, 131.2558], // Papua Barat Daya
};

/**
 * Nilai bawaan asumsi konsumsi 14 hari per provinsi (ton).
 * Berlabel ASUMSI sampai angka konsumsi resmi per provinsi ditambahkan ke data/snapshot/acuan.json.
 */
export const ASUMSI_KONSUMSI_14H_TON: Record<Komoditas, number> = {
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

export const ELASTISITAS_ASUMSI_DEFAULT = {
  rendah: -0.3,
  tengah: -0.5,
  tinggi: -0.7,
} as const;

export const TARIF_ANGKUT_ASUMSI_DEFAULT = 1800; // Rp / ton / km (ASUMSI)

function bulatkanSatuDesimal(val: number): number {
  return Math.round(val * 10) / 10;
}

export function hitungJarakHaversineKm(
  asalProvinsiId: string,
  tujuanProvinsiId: string,
): number | null {
  const c1 = KOORDINAT_38_PROVINSI[asalProvinsiId];
  const c2 = KOORDINAT_38_PROVINSI[tujuanProvinsiId];
  if (!c1 || !c2) return null;
  if (asalProvinsiId === tujuanProvinsiId) return 0;

  const R = 6371;
  const dLat = ((c2[0] - c1[0]) * Math.PI) / 180;
  const dLon = ((c2[1] - c1[1]) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((c1[0] * Math.PI) / 180) *
      Math.cos((c2[0] * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export interface OpsiSimulasi {
  /**
   * Konsumsi periode 14 hari (ton).
   * - Jika undefined: memakai ASUMSI_KONSUMSI_14H_TON[komoditas] (berlabel ASUMSI).
   * - Jika null atau <= 0: dianggap data konsumsi tidak tersedia, sehingga perubahan harga = null.
   */
  konsumsiPeriodeTon?: number | null;
  sumberKonsumsi?: string;
}

/**
 * Fungsi murni simulasi intervensi harga pangan sesuai PRD bagian 5.3.
 * Model elastisitas ilustratif (SIMULASI / ASUMSI), belum divalidasi secara kausal.
 */
export function simulasikanMurni(
  skenario: Skenario,
  opsi?: OpsiSimulasi,
): HasilSimulasi {
  const asumsi: string[] = [];
  const risiko: string[] = [];

  // 1. Validasi input negatif / tidak valid
  if (!Number.isFinite(skenario.volumeTon) || skenario.volumeTon < 0) {
    return {
      perubahanHargaPersen: null,
      biayaRupiah: null,
      jarakKm: null,
      waktuHari: null,
      asumsi: ['Simulasi ditolak: volume intervensi tidak boleh bernilai negatif.'],
      risiko: ['Input volume negatif tidak valid secara fisik maupun ekonomi.'],
    };
  }

  if (!Number.isFinite(skenario.tarifPerTonKm) || skenario.tarifPerTonKm < 0) {
    return {
      perubahanHargaPersen: null,
      biayaRupiah: null,
      jarakKm: null,
      waktuHari: null,
      asumsi: ['Simulasi ditolak: tarif angkut per ton-km tidak boleh negatif.'],
      risiko: ['Input tarif angkut negatif tidak valid.'],
    };
  }

  // 2. Aturan khusus SPHP (hanya untuk beras)
  if (skenario.jenis === 'sphp' && skenario.komoditas !== 'beras') {
    return {
      perubahanHargaPersen: null,
      biayaRupiah: null,
      jarakKm: null,
      waktuHari: null,
      asumsi: ['Penyaluran SPHP hanya berlaku untuk komoditas beras.'],
      risiko: ['Instrumen SPHP tidak dapat diterapkan pada komoditas non-beras.'],
    };
  }

  // 3. Kasus Tanpa Tindakan atau Volume 0
  if (skenario.jenis === 'tanpa_tindakan' || skenario.volumeTon === 0) {
    return {
      perubahanHargaPersen: { rendah: 0, tengah: 0, tinggi: 0 },
      biayaRupiah: 0,
      jarakKm: null,
      waktuHari: 0,
      asumsi: [
        skenario.jenis === 'tanpa_tindakan'
          ? '[SIMULASI] Skenario pembanding tanpa intervensi tambahan (0 ton).'
          : '[SIMULASI] Volume intervensi 0 ton tidak menambah pasokan pasar.',
      ],
      risiko: [
        'Tekanan harga dapat berlanjut jika tidak ada pasokan tambahan atau koreksi panen alami.',
      ],
    };
  }

  // 4. Validasi elastisitas (wajib negatif dan berhingga)
  const { rendah: eRendah, tengah: eTengah, tinggi: eTinggi } = skenario.elastisitas;
  if (
    !Number.isFinite(eRendah) ||
    !Number.isFinite(eTengah) ||
    !Number.isFinite(eTinggi) ||
    eRendah >= 0 ||
    eTengah >= 0 ||
    eTinggi >= 0
  ) {
    return {
      perubahanHargaPersen: null,
      biayaRupiah: null,
      jarakKm: null,
      waktuHari: null,
      asumsi: ['Elastisitas permintaan harus bernilai negatif (mis. -0,3 s.d. -0,7).'],
      risiko: ['Nilai elastisitas nol atau positif membuat rumus simulasi tidak terdefinisi.'],
    };
  }

  // 5. Cek ketersediaan data konsumsi periode
  const konsumsiInput =
    opsi && 'konsumsiPeriodeTon' in opsi
      ? opsi.konsumsiPeriodeTon
      : ASUMSI_KONSUMSI_14H_TON[skenario.komoditas];

  if (konsumsiInput === null || konsumsiInput === undefined || !Number.isFinite(konsumsiInput) || konsumsiInput <= 0) {
    return {
      perubahanHargaPersen: null,
      biayaRupiah: null,
      jarakKm: null,
      waktuHari: null,
      asumsi: [
        'Data konsumsi periode tidak tersedia — perkiraan perubahan harga tidak dihitung tanpa dasar konsumsi.',
      ],
      risiko: [
        'Lengkapi angka konsumsi periode resmi atau asumsi yang disetujui sebelum menghitung dampak harga.',
      ],
    };
  }

  const labelKonsumsi = opsi?.sumberKonsumsi
    ? `Konsumsi 14 hari (${opsi.sumberKonsumsi}): ${konsumsiInput.toLocaleString('id-ID')} ton`
    : `[ASUMSI] Konsumsi 14 hari per provinsi: ${konsumsiInput.toLocaleString('id-ID')} ton`;
  asumsi.push(labelKonsumsi);

  // 6. Batasi volume agar tambahan pasokan tidak melebihi konsumsi periode (PRD 5.3)
  let volumeEfektif = skenario.volumeTon;
  if (volumeEfektif > konsumsiInput) {
    volumeEfektif = konsumsiInput;
    asumsi.push(
      `[ASUMSI] Volume dibatasi ke ${konsumsiInput.toLocaleString('id-ID')} ton agar tambahan pasokan tidak melebihi konsumsi periode (input awal: ${skenario.volumeTon.toLocaleString('id-ID')} ton).`,
    );
    risiko.push(
      'Volume melebihi estimasi konsumsi 14 hari; kelebihan pasokan berisiko tidak terserap atau merusak harga petani.',
    );
  }

  // 7. Rumus PRD 5.3: perubahan_harga_% = -(tambahan_pasokan / konsumsi_periode) / |elastisitas| * 100
  const rasioPasokan = volumeEfektif / konsumsiInput;
  const hitungDampak = (e: number) => {
    const mentah = -(rasioPasokan / Math.abs(e)) * 100;
    // Batas wajar agar harga simulasi tidak jatuh di bawah -90%
    return bulatkanSatuDesimal(Math.max(-90, mentah));
  };

  const tigaNilai = [hitungDampak(eRendah), hitungDampak(eTengah), hitungDampak(eTinggi)].sort(
    (a, b) => b - a, // urutan: dampak terkecil (paling dekat 0) -> tengah -> dampak terbesar (paling negatif)
  );
  const perubahanHargaPersen = {
    rendah: tigaNilai[0] ?? 0,
    tengah: tigaNilai[1] ?? 0,
    tinggi: tigaNilai[2] ?? 0,
  };

  const fmtDesimalId = (v: number) => String(v).replace('.', ',');
  asumsi.push(
    `[ASUMSI] Rentang elastisitas harga: ${fmtDesimalId(eRendah)} / ${fmtDesimalId(eTengah)} / ${fmtDesimalId(eTinggi)} (model elastisitas ilustratif, bukan bukti kausal).`,
  );

  // 8. Hitung biaya, jarak, dan waktu tempuh sesuai jenis tindakan
  let jarakKm: number | null = null;
  let biayaRupiah: number | null = null;
  let waktuHari: number | null = null;

  if (skenario.jenis === 'fdp') {
    if (!skenario.asalProvinsiId) {
      risiko.push('Provinsi asal pasokan FDP belum dipilih sehingga jarak dan biaya angkut tidak dapat dihitung.');
      asumsi.push('[ASUMSI] Pilih provinsi asal kandidat FDP untuk menghitung estimasi biaya angkut.');
    } else if (skenario.asalProvinsiId === skenario.provinsiId) {
      jarakKm = 0;
      biayaRupiah = 0;
      waktuHari = 1;
      risiko.push('Provinsi asal sama dengan provinsi tujuan; FDP umumnya digunakan untuk pasokan antarwilayah.');
    } else {
      jarakKm = hitungJarakHaversineKm(skenario.asalProvinsiId, skenario.provinsiId);
      if (jarakKm !== null) {
        biayaRupiah = Math.round(volumeEfektif * jarakKm * skenario.tarifPerTonKm);
        // Asumsi kecepatan efektif distribusi ~350 km/hari (termasuk bongkar muat)
        waktuHari = Math.max(1, Math.min(7, Math.ceil(jarakKm / 350)));
        asumsi.push(
          `[ASUMSI] Jarak ${jarakKm.toLocaleString('id-ID')} km adalah garis lurus (haversine), bukan jarak jalan atau laut sebenarnya; tarif Rp ${skenario.tarifPerTonKm.toLocaleString('id-ID')}/ton/km.`,
        );
        asumsi.push(
          '[ASUMSI] Waktu tempuh dihitung dari asumsi rata-rata 350 km/hari termasuk bongkar muat.',
        );
        risiko.push(
          'Keterlambatan kapal/truk, cuaca, dan susut hortikultura dapat menunda efek penurunan harga di pasar tujuan.',
        );
      } else {
        risiko.push('Koordinat provinsi asal atau tujuan tidak ditemukan untuk menghitung jarak haversine.');
      }
    }
  } else if (skenario.jenis === 'gpm') {
    biayaRupiah = Math.round(volumeEfektif * 1_250_000);
    waktuHari = 1;
    asumsi.push(
      '[ASUMSI] Estimasi biaya operasional GPM Rp 1.250.000/ton (ilustratif, bukan tarif resmi).',
    );
    risiko.push(
      'Dampak GPM biasanya bersifat lokal di sekitar titik pasar murah dan bergantung pada serapan konsumen.',
    );
  } else {
    // SPHP (khusus beras)
    biayaRupiah = Math.round(volumeEfektif * 950_000);
    waktuHari = 2;
    asumsi.push(
      '[ASUMSI] Estimasi biaya distribusi SPHP Rp 950.000/ton (ilustratif, bukan tarif resmi).',
    );
    risiko.push(
      'Efektivitas SPHP bergantung pada ketersediaan stok gudang wilayah dan kepatuhan pengecer.',
    );
  }

  return {
    perubahanHargaPersen,
    biayaRupiah,
    jarakKm,
    waktuHari,
    asumsi,
    risiko,
  };
}

/**
 * Mengidentifikasi provinsi kandidat asal FDP berdasarkan harga jauh di bawah rata-rata antarprovinsi.
 * Sesuai PRD 5.3: ini pendekatan dari harga, BUKAN bukti surplus stok.
 */
export function cariKandidatAsalFdp(
  ringkasan: RingkasanProvinsi[],
  tujuanProvinsiId: string,
): { kandidat: RingkasanProvinsi[]; rataRataHarga: number | null; catatan: string } {
  const valid = ringkasan.filter(
    (p) => p.provinsiId !== tujuanProvinsiId && p.harga !== null && p.harga > 0,
  );
  if (valid.length === 0) {
    return {
      kandidat: [],
      rataRataHarga: null,
      catatan: 'Belum ada provinsi lain dengan data harga aktual untuk dibandingkan.',
    };
  }

  const rataRataHarga = Math.round(
    valid.reduce((acc, item) => acc + (item.harga ?? 0), 0) / valid.length,
  );

  // Utamakan provinsi dengan harga di bawah rata-rata dan berstatus Normal
  const diBawahRata = valid
    .filter((p) => (p.harga ?? Infinity) <= rataRataHarga && p.risiko === 'normal')
    .sort((a, b) => (a.harga ?? Infinity) - (b.harga ?? Infinity));

  const kandidat =
    diBawahRata.length > 0
      ? diBawahRata
      : [...valid].sort((a, b) => (a.harga ?? Infinity) - (b.harga ?? Infinity)).slice(0, 6);

  return {
    kandidat,
    rataRataHarga,
    catatan:
      'Kandidat dipilih karena harganya di bawah rata-rata antarprovinsi — ini pendekatan dari harga, bukan bukti surplus stok.',
  };
}

/**
 * Menghitung perubahan harga aktual tercatat setelah tanggal keputusan (PRD F5).
 * Mengembalikan null bila belum ada pengamatan setelah tanggalKeputusan.
 */
export function hitungHasilAktualSetelahKeputusan(
  deret: TitikHarga[],
  tanggalKeputusan: string,
): {
  perubahanPersen: number | null;
  hargaAwal: number | null;
  tanggalAwal: string | null;
  hargaAkhir: number | null;
  tanggalAkhir: string | null;
} {
  const urut = [...deret]
    .filter((t) => Number.isFinite(t.harga) && t.harga > 0)
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));

  let awal: TitikHarga | null = null;
  for (let i = urut.length - 1; i >= 0; i--) {
    const item = urut[i];
    if (item && item.tanggal <= tanggalKeputusan) {
      awal = item;
      break;
    }
  }

  const setelah = urut.filter((t) => t.tanggal > tanggalKeputusan);
  const akhir = setelah[setelah.length - 1] ?? null;

  if (!awal || !akhir || awal.harga <= 0) {
    return {
      perubahanPersen: null,
      hargaAwal: awal?.harga ?? null,
      tanggalAwal: awal?.tanggal ?? null,
      hargaAkhir: akhir?.harga ?? null,
      tanggalAkhir: akhir?.tanggal ?? null,
    };
  }

  return {
    perubahanPersen: bulatkanSatuDesimal(((akhir.harga - awal.harga) / awal.harga) * 100),
    hargaAwal: awal.harga,
    tanggalAwal: awal.tanggal,
    hargaAkhir: akhir.harga,
    tanggalAkhir: akhir.tanggal,
  };
}
