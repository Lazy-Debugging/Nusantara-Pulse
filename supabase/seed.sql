-- NUSANTARA PULSE — Data Contoh Awal Rapor Keputusan (CONTOH)
-- Jalankan setelah supabase/schema.sql.
-- Seluruh entri di bawah berlabel CONTOH (buatan tim untuk demo, bukan tindakan pemerintah resmi).

INSERT INTO public.catatan_keputusan (
  id,
  provinsi_id,
  komoditas,
  skenario,
  hasil,
  alasan,
  status,
  label,
  dibuat_pada,
  diperbarui_pada
) VALUES
(
  'KEP-CONTOH-13-CABAI-01',
  '13',
  'cabai_merah',
  '{
    "jenis": "fdp",
    "provinsiId": "13",
    "komoditas": "cabai_merah",
    "tanggal": "2026-12-04",
    "volumeTon": 24,
    "asalProvinsiId": "35",
    "elastisitas": { "rendah": -0.3, "tengah": -0.5, "tinggi": -0.7 },
    "tarifPerTonKm": 1800
  }'::jsonb,
  '{
    "perubahanHargaPersen": { "rendah": -14.3, "tengah": -20.0, "tinggi": -33.3 },
    "biayaRupiah": 66787200,
    "jarakKm": 1546,
    "waktuHari": 5,
    "asumsi": [
      "[ASUMSI] Konsumsi 14 hari per provinsi: 240 ton",
      "[ASUMSI] Rentang elastisitas harga: -0.3 / -0.5 / -0.7 (model elastisitas ilustratif, bukan bukti kausal).",
      "[ASUMSI] Jarak 1.546 km adalah garis lurus (haversine), bukan jarak jalan atau laut sebenarnya; tarif Rp 1.800/ton/km."
    ],
    "risiko": [
      "Keterlambatan kapal/truk, cuaca, dan susut hortikultura dapat menunda efek penurunan harga di pasar tujuan."
    ]
  }'::jsonb,
  '[CONTOH] Harga cabai merah Sumatera Barat menembus ambang Siaga (>10% di atas median 30 hari). Diusulkan fasilitasi distribusi 24 ton dari provinsi berharga lebih rendah (Jawa Timur) untuk meredam gejolak menjelang akhir tahun.',
  'dilaksanakan',
  'CONTOH',
  '2026-12-04T06:30:00Z',
  '2026-12-08T08:15:00Z'
),
(
  'KEP-CONTOH-19-CABAI-02',
  '19',
  'cabai_merah',
  '{
    "jenis": "gpm",
    "provinsiId": "19",
    "komoditas": "cabai_merah",
    "tanggal": "2026-12-08",
    "volumeTon": 18,
    "elastisitas": { "rendah": -0.3, "tengah": -0.5, "tinggi": -0.7 },
    "tarifPerTonKm": 1800
  }'::jsonb,
  '{
    "perubahanHargaPersen": { "rendah": -10.7, "tengah": -15.0, "tinggi": -25.0 },
    "biayaRupiah": 22500000,
    "jarakKm": null,
    "waktuHari": 1,
    "asumsi": [
      "[ASUMSI] Konsumsi 14 hari per provinsi: 240 ton",
      "[ASUMSI] Rentang elastisitas harga: -0.3 / -0.5 / -0.7 (model elastisitas ilustratif, bukan bukti kausal).",
      "[ASUMSI] Estimasi biaya operasional GPM Rp 1.250.000/ton (ilustratif, bukan tarif resmi)."
    ],
    "risiko": [
      "Dampak GPM biasanya bersifat lokal di sekitar titik pasar murah dan bergantung pada serapan konsumen."
    ]
  }'::jsonb,
  '[CONTOH] Lonjakan harga cabai merah di Kepulauan Bangka Belitung melewati ambang Siaga. Gerakan Pangan Murah 18 ton sedang ditinjau untuk meredam tekanan di pasar tradisional utama.',
  'ditinjau',
  'CONTOH',
  '2026-12-08T09:00:00Z',
  '2026-12-08T09:00:00Z'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.riwayat_keputusan (keputusan_id, waktu, status, catatan)
SELECT 'KEP-CONTOH-13-CABAI-01', '2026-12-04T06:30:00Z', 'ditinjau', '[CONTOH] Peringatan Siaga cabai merah terdeteksi; skenario FDP 24 ton mulai ditinjau.'
WHERE NOT EXISTS (
  SELECT 1 FROM public.riwayat_keputusan
  WHERE keputusan_id = 'KEP-CONTOH-13-CABAI-01' AND status = 'ditinjau'
);

INSERT INTO public.riwayat_keputusan (keputusan_id, waktu, status, catatan)
SELECT 'KEP-CONTOH-13-CABAI-01', '2026-12-05T04:00:00Z', 'diputuskan', '[CONTOH] Skenario FDP 24 ton disetujui dengan pemantauan biaya angkut dan susut hortikultura.'
WHERE NOT EXISTS (
  SELECT 1 FROM public.riwayat_keputusan
  WHERE keputusan_id = 'KEP-CONTOH-13-CABAI-01' AND status = 'diputuskan'
);

INSERT INTO public.riwayat_keputusan (keputusan_id, waktu, status, catatan)
SELECT 'KEP-CONTOH-13-CABAI-01', '2026-12-08T08:15:00Z', 'dilaksanakan', '[CONTOH] Pengiriman bertahap ke pasar tradisional tujuan dicatat; menunggu evaluasi harga aktual.'
WHERE NOT EXISTS (
  SELECT 1 FROM public.riwayat_keputusan
  WHERE keputusan_id = 'KEP-CONTOH-13-CABAI-01' AND status = 'dilaksanakan'
);

INSERT INTO public.riwayat_keputusan (keputusan_id, waktu, status, catatan)
SELECT 'KEP-CONTOH-19-CABAI-02', '2026-12-08T09:00:00Z', 'ditinjau', '[CONTOH] Usulan GPM 18 ton dicatat untuk merespons peringatan Siaga di Kepulauan Bangka Belitung.'
WHERE NOT EXISTS (
  SELECT 1 FROM public.riwayat_keputusan
  WHERE keputusan_id = 'KEP-CONTOH-19-CABAI-02' AND status = 'ditinjau'
);
