# NUSANTARA PULSE

**Lihat gejolaknya, uji pilihannya, tagih keputusannya.**

Prototipe pendukung keputusan intervensi harga pangan berbasis peta 3D Indonesia untuk lomba Web Application Competition TECHCOMFEST 2027 (Sub-tema 1: Smart Governance & Public Service, SDG 16).

> **Penafian:** Aplikasi ini adalah karya mahasiswa dan prototipe pendukung keputusan. Ini bukan situs resmi pemerintah dan tidak mewakili instansi mana pun.

## Status Saat Ini
Tahap **Prompt 0 (Fondasi)**:
- Next.js App Router + TypeScript strict + Tailwind CSS terkonfigurasi dengan palet warna resmi proyek.
- Kontrak tipe bersama di `lib/types.ts` dan fungsi data sementara (`CONTOH`) di `lib/data/index.ts`.
- Kanvas 3D percobaan di `/peta` untuk memverifikasi rendering WebGL, ekstrusi low-poly, interaksi klik/hover, dan fallback tabel 2D.
- Halaman `/`, `/peta`, `/keputusan`, dan `/metodologi` tersedia dengan keterangan jujur untuk bagian yang dikerjakan pada fase berikutnya (A1, B1, A2, B2).

## Cara Menjalankan Lokal
1. Pasang dependensi:
   ```bash
   npm install
   ```
2. Salin contoh variabel lingkungan (opsional pada Prompt 0; wajib mulai B2):
   ```bash
   cp .env.example .env.local
   ```
3. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
4. Buka `http://localhost:3000` di peramban.

## Pemeriksaan Kualitas
```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Arsitektur Singkat
- `app/`: Halaman App Router (`/`, `/peta`, `/keputusan`, `/metodologi`) dan Route Handlers (mulai B2).
- `components/scene/`: Komponen 3D Three.js / React Three Fiber (client-only via `dynamic(..., { ssr: false })`).
- `components/ui/`: Komponen antarmuka bersama dan tabel 2D aksesibel.
- `lib/types.ts`: Kontrak tipe bersama antar Jalur A dan Jalur B.
- `lib/data/` & `lib/model/`: Pembaca data, prakiraan statistik, peringatan, dan simulator.
- `docs/`: PRD (`docs/PRD.md`) dan catatan sumber data (`docs/DATA_SOURCES.md`).

## Sumber Data
- Harga pangan (Jalur B1): PIHPS Nasional Bank Indonesia (`https://www.bi.go.id/hargapangan`).
- Pada tahap Prompt 0, seluruh angka masih berupa fixture berlabel `CONTOH`.
