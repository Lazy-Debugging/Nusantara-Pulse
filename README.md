# NUSANTARA PULSE

**Pantau tren harganya, baca prediksinya, ratain pasokannya.**

Website 3D interaktif yang membuat keputusan intervensi harga pangan di 38 provinsi Indonesia dapat **dilihat, diuji, dan dipertanggungjawabkan** secara terbuka.

Dibangun untuk **Web Application Competition TECHCOMFEST 2027** — Sub-tema 1: *Smart Governance & Public Service* (**SDG 16**: Perdamaian, Keadilan, dan Kelembagaan yang Tangguh).

- **Aplikasi Produksi (Vercel):** https://nusantara-pulse-pi.vercel.app
- **Repositori GitHub:** https://github.com/Lazy-Debugging/Nusantara-Pulse
- **Naskah Video Demo (3–4 menit):** [`docs/DEMO_SCRIPT.md`](./docs/DEMO_SCRIPT.md)

> **Penafian:** Aplikasi ini adalah karya mahasiswa dan prototipe pendukung keputusan. Ini **bukan situs resmi pemerintah** dan tidak mewakili instansi mana pun. Seluruh catatan keputusan buatan tim berlabel **`CONTOH`**.

---

## Keterkaitan dengan SDG 16

| Target SDG 16 | Implementasi Nyata di NUSANTARA PULSE |
|---|---|
| **16.6** Lembaga yang efektif, akuntabel, dan transparan | Setiap intervensi di **Rapor Keputusan** wajib menyertakan alasan tertulis (min. 15 karakter), disimpan dengan riwayat **append-only** di PostgreSQL Supabase (trigger mencegah edit/hapus riwayat), dan dipantau keterbukaannya. |
| **16.7** Pengambilan keputusan yang responsif dan inklusif | Peringatan **Siaga** yang belum ditindaklanjuti ditandai secara terbuka di peta 3D maupun tab antrean Rapor Keputusan lengkap dengan umur hari sejak pengamatan terakhir. |
| **16.10** Akses publik terhadap informasi | Seluruh sumber data resmi, tanggal unduh, rumus peringatan, hasil uji prakiraan (*rolling-origin* MAPE), asumsi simulasi, dan keterbatasan model dibuka apa adanya di halaman **Data & Metodologi** (`/metodologi`). |

---

## Fitur Utama

1. **Beranda Scrollytelling 3D (`/`)**
   - Tur 4 babak (*Lihat Gejolaknya → Uji Pilihannya → Tagih Keputusannya → Masuk Peta*) di atas satu kanvas 3D persisten (`SharedSceneHost`) dengan transisi kamera tanpa kedipan langsung ke karakter di `/peta`.
2. **Panggung Peta 3D 38 Provinsi (`/peta`)**
   - Ekstrusi 3D berbasis **GeoJSON asli 38 provinsi Indonesia** + latar daratan dunia (*Natural Earth 1:110m*), bergaya *Tropical Explorer Light Theme*.
   - **Mode Karakter 3rd-POV** (berjalan di darat & berlayar otomatis di laut memakai model `.glb`, kontrol `WASD`/panah, klik pulau, kamera putar seret/`Q`/`R`, serta *thumbstick* 360° gaya Roblox di HP) + **Mode Kamera Orbit**.
   - **Panduan & Pilih Komoditas** saat membuka peta (*"Halo Explorer! Mau cari komoditas apa?"*) + **Pencarian 38 Provinsi** (akses cepat provinsi kecil seperti DKI Jakarta & DIY) + **Alternatif Tabel 2D Aksesibel** untuk perangkat tanpa WebGL atau pembaca layar.
3. **Mesin Waktu & Prakiraan Statistik Terverifikasi**
   - Slider **131 hari kerja** PIHPS BI (`12 Juni – 11 Desember 2026`) yang mengubah tinggi & warna 38 provinsi menggunakan **data ≤ tanggal `T` saja** (teruji anti-kebocoran data masa depan lewat Vitest).
   - Tombol **"Tampilkan yang Sebenarnya Terjadi"** untuk menumpuk garis harga aktual setelah `T` di atas grafik prakiraan.
   - Membandingkan 3 metode statistik murni (*Naif*, *MA-5H*, *Damped Holt*) dengan uji bergulir (*rolling-origin* MAPE) & pita ketidakpastian `P10–P90`.
   - Ringkasan bahasa alami opsional lewat **Gemini API** (tidak digunakan untuk menghitung atau mengarang harga).
4. **Simulator Kebijakan 3D (GPM, FDP, SPHP, Tanpa Tindakan)**
   - Bandingkan hingga **3 skenario berdampingan** dengan parameter asumsi terbuka (elastisitas, konsumsi 14 hari, tarif angkut) yang dapat diubah langsung oleh pengguna.
   - Visualisasi 3D langsung pada peta: pilar perbandingan Sebelum vs Sesudah (`SIMULASI`), rute lengkung ilustratif FDP + truk/kapal bergerak, gudang asal, dan pasar tujuan.
   - Penyaluran **SPHP** dikunci khusus untuk komoditas **Beras**; volume dibatasi ≤ konsumsi periode.
5. **Rapor Keputusan Append-Only (`/keputusan`)**
   - Didukung **Supabase PostgreSQL** dengan **Row Level Security (RLS)**: publik hanya membaca, penulisan hanya melalui server Next.js dengan cookie sesi **Peran Demo Analis** bertanda tangan HMAC-SHA256 (`HttpOnly`), validasi **Zod**, dan *rate limiting*.
   - Navigasi 2 tab (**Rapor & Riwayat** dengan stepper 4 tahap + **Siaga Belum Ditangani**), tombol **"Lihat di peta"** dengan *deep-link* provinsi & komoditas, serta form *pre-filled* langsung dari Simulator.
6. **Data & Metodologi (`/metodologi`)**
   - 4 tab interaktif (*Sumber & Label Data*, *Aturan Peringatan*, *Uji Prakiraan MAPE*, *Simulasi & Batasan*), kamus 5 label kejujuran data, filter horizon `7H`/`14H`, dan tampilan kartu responsif di HP.

---

## Kejujuran Data & Sumber Resmi

Setiap angka di aplikasi memiliki label status: **`AKTUAL`**, **`PREDIKSI`**, **`SIMULASI`**, **`ASUMSI`**, atau **`CONTOH`**.

- **Harga Pangan (`AKTUAL`)**: **PIHPS Nasional Bank Indonesia** (`https://www.bi.go.id/hargapangan`), Pasar Tradisional, Laporan Harian Hari Kerja Senin–Jumat, diunduh **12 Desember 2026**, rentang **12 Juni 2026 – 11 Desember 2026** (**131 hari kerja**, seluruh **10 komoditas strategis**).
- **Cakupan jujur**: 34 dari 38 provinsi tersedia di PIHPS; **4 provinsi pemekaran Papua** (`Papua Selatan`, `Papua Tengah`, `Papua Pegunungan`, `Papua Barat Daya`) belum dipisahkan di survei PIHPS dan ditampilkan jujur sebagai *Data tidak tersedia* tanpa badge `AKTUAL`. Sel kosong (`1,21%`) tidak diisi angka karangan.
- **Temuan jujur uji bergulir (MAPE)**: Dari **20 kombinasi** (10 komoditas × horizon `7H` & `14H`), metode **Naif (Harga Terakhir)** meraih MAPE terendah pada **19 dari 20 kombinasi** (sementara *Damped Holt* unggul tipis pada Daging Ayam `14H`). Aplikasi tidak menutupi temuan ini dan menampilkan metode pemenang beserta `MAPE` dan `MAPE Naif` apa adanya.
- Detail lengkap tercatat pada [`docs/DATA_SOURCES.md`](./docs/DATA_SOURCES.md).

---

## Stack Teknologi

- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript strict, Tailwind CSS v4
- **3D & Animasi**: Three.js, `@react-three/fiber`, `@react-three/drei`, Framer Motion, Lucide React
- **Visualisasi & State**: Recharts, Zustand, Zod
- **Basis Data & API**: Supabase PostgreSQL (RLS + trigger *append-only*), Next.js Route Handlers, Google Gemini API (opsional)
- **Pengujian & Hosting**: Vitest (21 unit & integration tests), Vercel

---

## Struktur Proyek

```text
app/                  Halaman App Router (/, /peta, /keputusan, /metodologi) & Route Handlers (/api/*)
components/scene/     Kanvas 3D persisten, peta GeoJSON 38 provinsi, karakter 3rd-POV, overlay simulasi
components/ui/        Antarmuka Tropical Explorer, panduan peta, tabel 2D, grafik, MetodologiClient
components/keputusan/ Antarmuka Rapor Keputusan (2 tab, stepper, modal catat keputusan)
lib/data/             Pembaca snapshot PIHPS & layanan server Supabase + sesi demo HMAC
lib/model/            Aturan peringatan (5.1), prakiraan rolling-origin (5.2), simulator murni (5.3) + Vitest
lib/types.ts          Kontrak tipe TypeScript bersama
data/raw/             Berkas unduhan asli PIHPS BI (tidak disunting)
data/snapshot/        JSON bersih 10 komoditas + metadata hasil scripts/clean-pihps.mjs
public/geo/           GeoJSON 38 provinsi Indonesia & latar dunia 1:110m
public/models/        Model 3D .glb karakter & kapal Nusantara
supabase/             Skema tabel, RLS, trigger append-only (schema.sql) & data contoh (seed.sql)
docs/                 PRD, catatan sumber data, dan naskah video demo
```

---

## Cara Menjalankan Secara Lokal

### 1. Pasang dependensi
```bash
npm install
```

### 2. Siapkan variabel lingkungan
Salin `.env.example` menjadi `.env.local` dan isi kredensial Anda:
```bash
cp .env.example .env.local
```
Variabel yang digunakan:
- `NEXT_PUBLIC_SUPABASE_URL` — URL proyek Supabase
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — *Publishable/Anon key* Supabase
- `SUPABASE_SERVICE_ROLE_KEY` — *Service role key* (khusus server, jangan pernah di-commit)
- `DEMO_SESSION_SECRET` — String acak min. 32 karakter untuk tanda tangan cookie sesi Peran Demo Analis
- `GEMINI_API_KEY` *(opsional)* — Kunci Google AI Studio untuk fitur Ringkasan Asisten AI (default model: `gemini-3.1-flash-lite` dengan *fallback* otomatis)
- `BPS_API_KEY` *(opsional)* — Kunci WebAPI resmi BPS (`https://webapi.bps.go.id/developer/`) untuk fitur Data Pendukung BPS (indikator strategis & Berita Resmi Statistik per provinsi pada `/api/bps-pendukung`); tanpa kunci ini, data harga utama PIHPS BI dan `/api/pihps-live` tetap berjalan penuh.

### 3. Siapkan skema Supabase (sekali saja)
Jalankan berkas berikut secara berurutan di **Supabase SQL Editor**:
1. [`supabase/schema.sql`](./supabase/schema.sql) — membuat tabel `catatan_keputusan` & `riwayat_keputusan`, RLS baca-publik, serta trigger anti-hapus & *append-only*.
2. [`supabase/seed.sql`](./supabase/seed.sql) — mengisi 2 catatan contoh awal berlabel `CONTOH`.

### 4. Jalankan server pengembangan
```bash
npm run dev
```
Buka `http://localhost:3000`.

---

## Pemeriksaan Kualitas & Pengujian

```bash
npm test             # 21 test Vitest (peringatan, rolling-origin anti-bocoran, simulasi tepi)
npm run lint         # ESLint
npx tsc --noEmit     # TypeScript strict check
npm run build        # Production build (Next.js)
```
