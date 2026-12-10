# Catatan Sumber Data dan Keterbatasan

Dokumen ini mencatat sumber data resmi yang digunakan, tanggal unduh, serta bagian yang datanya tidak tersedia.

## Peta Batas Wilayah Indonesia (Tahap A1 — Terpasang)
- **Sumber**: Repositori [`ardian28/GeoJson-Indonesia-38-Provinsi`](https://github.com/ardian28/GeoJson-Indonesia-38-Provinsi) (`Provinsi/38 Provinsi Indonesia - Provinsi.json`).
- **Berkas lokal**: `public/geo/indonesia-38-provinsi.geojson` (diunduh 10 Desember 2026).
- **Lisensi**: MIT License (Copyright 2024 Ardian Saputra Hasibuan).
- **Ukuran & Cakupan**: `865.886 bytes` (~846 KB), 38 provinsi (`Polygon` dan `MultiPolygon`, 1 lubang poligon pada Papua Pegunungan, total 22.137 titik).
- **Catatan normalisasi kode**: Pada berkas asli, provinsi pemekaran Papua berbagi `KODE_PROV` `"91"` dan `"92"`. Aplikasi menormalisasi kode BPS berbasis nama provinsi (`Papua` → `91`, `Papua Barat` → `92`, `Papua Selatan` → `93`, `Papua Tengah` → `94`, `Papua Pegunungan` → `95`, `Papua Barat Daya` → `96`) agar setiap dari 38 provinsi memiliki kunci unik dan cocok dengan kontrak data.

## Peta Latar Belakang Dunia (Non-Interaktif)
- **Sumber**: Natural Earth 1:110m Cultural Vectors (`ne_110m_admin_0_countries.json`).
- **Berkas lokal**: `public/geo/world-backdrop-110m.geojson` (`157.061 bytes` / ~153 KB, 175 negara dengan Indonesia & Antartika dikecualikan agar tidak tumpang tindih dengan 38 provinsi Indonesia).
- **Lisensi**: Public Domain (Natural Earth).
- **Fungsi**: Latar visual geografis non-interaktif (1 *draw call*); area jelajah dan pemeriksaan data tetap khusus Indonesia.

## Data Harga Pangan (Tahap Prompt 0 / Menunggu Jalur B1)
- Belum ada data unduhan PIHPS pada `data/raw/`.
- Aplikasi saat ini membaca fixture statis berlabel `CONTOH` dari `lib/data/fixtures.ts` (mencakup 9 provinsi contoh).
- Provinsi di luar cakupan fixture contoh ditampilkan abu-abu dengan status `Data tidak tersedia` (tidak diisi angka karangan).

## Rencana Tahap Berikutnya
- **Jalur B1**: Unduh data historis PIHPS Nasional Bank Indonesia (beras, cabai merah, bawang merah) ke `data/raw/`, catat tanggal unduh, cakupan provinsi, dan provinsi yang datanya kosong.
- **Acuan HET/HAP & Konsumsi**: Jika data resmi per provinsi belum ditemukan hingga Jalur B2, aturan terkait ditandai `Data tidak tersedia` atau memakai nilai fallback berlabel `ASUMSI` yang dapat diubah pengguna.
