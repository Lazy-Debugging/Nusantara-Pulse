# Catatan Sumber Data dan Keterbatasan

Dokumen ini mencatat sumber data resmi yang digunakan, tanggal unduh, serta bagian yang datanya tidak tersedia.

## 1. Peta Batas Wilayah Indonesia (Tahap A1 — Terpasang)
- **Sumber**: Repositori [`ardian28/GeoJson-Indonesia-38-Provinsi`](https://github.com/ardian28/GeoJson-Indonesia-38-Provinsi) (`Provinsi/38 Provinsi Indonesia - Provinsi.json`).
- **Berkas lokal**: `public/geo/indonesia-38-provinsi.geojson` (diunduh 10 Desember 2026).
- **Lisensi**: MIT License (Copyright 2024 Ardian Saputra Hasibuan).
- **Ukuran & Cakupan**: `865.886 bytes` (~846 KB), 38 provinsi (`Polygon` dan `MultiPolygon`, 1 lubang poligon pada Papua Pegunungan, total 22.137 titik).
- **Catatan normalisasi kode**: Pada berkas asli, provinsi pemekaran Papua berbagi `KODE_PROV` `"91"` dan `"92"`. Aplikasi menormalisasi kode BPS berbasis nama provinsi (`Papua` → `91`, `Papua Barat` → `92`, `Papua Selatan` → `93`, `Papua Tengah` → `94`, `Papua Pegunungan` → `95`, `Papua Barat Daya` → `96`) agar setiap dari 38 provinsi memiliki kunci unik dan cocok dengan kontrak data.

## 2. Peta Latar Belakang Dunia (Non-Interaktif)
- **Sumber**: Natural Earth 1:110m Cultural Vectors (`ne_110m_admin_0_countries.json`).
- **Berkas lokal**: `public/geo/world-backdrop-110m.geojson` (`157.061 bytes` / ~153 KB, 175 negara dengan Indonesia & Antartika dikecualikan agar tidak tumpang tindih dengan 38 provinsi Indonesia).
- **Lisensi**: Public Domain (Natural Earth).
- **Fungsi**: Latar visual geografis non-interaktif (1 *draw call*); area jelajah dan pemeriksaan data tetap khusus Indonesia.

## 3. Data Harga Pangan Historis (Tahap B1 — Terpasang)
- **Sumber**: **Pusat Informasi Harga Pangan Strategis (PIHPS) Nasional, Bank Indonesia** (`https://www.bi.go.id/hargapangan/TabelHarga/PasarTradisionalKomoditas`).
- **Atribusi & Ketentuan**: *Hak Cipta © 2022 PIHPS Nasional — Survei Harga Pangan Harian (Pasar Tradisional, 82 kota IHK, hari kerja Senin–Jumat)*.
- **Tanggal unduh**: **12 Desember 2026** (3 komoditas awal via tombol Download resmi `.xlsx`, 7 komoditas lainnya via skrip pengambilan sekali jalan `scripts/fetch-pihps-remaining.mjs` dengan jeda 2 detik antar permintaan sesuai PRD bagian 4, tanpa menyunting berkas asli).
- **Rentang data**: **12 Juni 2026 s.d. 11 Desember 2026** (**131 hari kerja**).
- **Seluruh 10 Komoditas Strategis PIHPS (`data/raw/`, tidak diedit)**:
  1. `data/raw/pihps-beras-2026-06-12_2026-12-11.xlsx` — **Beras (kg)** (`cat_1`)
  2. `data/raw/pihps-daging-ayam-2026-06-12_2026-12-11.json` — **Daging Ayam (kg)** (`cat_2`)
  3. `data/raw/pihps-daging-sapi-2026-06-12_2026-12-11.json` — **Daging Sapi (kg)** (`cat_3`)
  4. `data/raw/pihps-telur-ayam-2026-06-12_2026-12-11.json` — **Telur Ayam (kg)** (`cat_4`)
  5. `data/raw/pihps-bawang-merah-2026-06-12_2026-12-11.xlsx` — **Bawang Merah (kg)** (`cat_5`)
  6. `data/raw/pihps-bawang-putih-2026-06-12_2026-12-11.json` — **Bawang Putih (kg)** (`cat_6`)
  7. `data/raw/pihps-cabai-merah-2026-06-12_2026-12-11.xlsx` — **Cabai Merah (kg)** (`cat_7`)
  8. `data/raw/pihps-cabai-rawit-2026-06-12_2026-12-11.json` — **Cabai Rawit (kg)** (`cat_8`)
  9. `data/raw/pihps-minyak-goreng-2026-06-12_2026-12-11.json` — **Minyak Goreng (kg)** (`cat_9`)
  10. `data/raw/pihps-gula-pasir-2026-06-12_2026-12-11.json` — **Gula Pasir (kg)** (`cat_10`)
- **Berkas bersih (`data/snapshot/`, dihasilkan oleh `node scripts/clean-pihps.mjs`)**:
  - 10 berkas `data/snapshot/harga-*.json` (satu per komoditas PIHPS)
  - `data/snapshot/provinsi-map.json` (pemetaan 38 kode BPS ↔ nama PIHPS, termasuk normalisasi `DI Yogyakarta` → `34 Daerah Istimewa Yogyakarta`)
  - `data/snapshot/metadata.json`
- **Cakupan & Data Tidak Tersedia (Jujur, Tidak Dikarang)**:
  - **34 provinsi** tersedia dari PIHPS Nasional.
  - **4 provinsi pemekaran Papua** belum dipisahkan dalam survei PIHPS Nasional dan ditampilkan apa adanya sebagai **`Data tidak tersedia`**:
    - `93` — Papua Selatan
    - `94` — Papua Tengah
    - `95` — Papua Pegunungan
    - `96` — Papua Barat Daya
  - **Hari kosong / tanpa pelaporan (`-`)**: **54 dari 4.454 sel (`1,21%`)** per komoditas (terutama saat hari tanpa pembaruan survei di provinsi tertentu). Sel kosong **tidak diisi angka karangan / tidak diinterpolasi**.

## 4. Acuan HET/HAP dan Konsumsi Per Provinsi (`data/snapshot/acuan.json`)
- **Status**: **Data tidak tersedia** — acuan resmi HET/HAP per zona dan angka konsumsi resmi 14 hari per provinsi belum diisikan dari dokumen regulasi resmi.
- **Konsekuensi jujur**: Aturan peringatan berbasis HET/HAP dinonaktifkan secara otomatis sampai dokumen sumber resmi ditambahkan; ambang peringatan berbasis selisih median 30 hari (`≥ 10% Siaga`, `≥ 5% Waspada`) berlabel **`ASUMSI`**.

## 5. Integrasi Pendukung Live Opsional (Server-Only dengan Fallback Otomatis)
- **PIHPS Live Check (`/api/pihps-live`)**: Memanggil endpoint resmi PIHPS Nasional Bank Indonesia (`GetGridDataKomoditas`, 14 hari terakhir, *cache* server 1 jam, *timeout* 8 detik) atas permintaan pengguna di panel detail provinsi (`/peta`) untuk membandingkan harga terbaru portal BI terhadap snapshot lokal. Jika portal BI tidak merespons, aplikasi otomatis kembali (*fallback*) ke snapshot resmi 11 Desember 2026 tanpa mengarang angka.
- **WebAPI Resmi BPS (`/api/bps-pendukung`)**: Integrasi opsional ke `https://webapi.bps.go.id/v1/api/list` (`model/indicators` dan `model/pressrelease`, domain `{kode_bps}00`, *cache* server 1 jam) yang aktif bila `BPS_API_KEY` diisi di `.env.local` / Vercel. Menampilkan Indikator Strategis & Berita Resmi Statistik (BRS) terbaru berlabel **`AKTUAL`** sebagai konteks pendukung provinsi; bila kunci belum diisi, antarmuka menyatakan status nonaktif secara jujur.
