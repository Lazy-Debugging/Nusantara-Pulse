# AGENTS.md: NUSANTARA PULSE

Aturan ini berlaku untuk setiap tugas. Spesifikasi produk ada di `docs/PRD.md`. Baca PRD sebelum merencanakan fitur apa pun.

## Konteks
- Lomba: Web Application Competition TECHCOMFEST 2027, Sub-tema 1 Smart Governance & Public Service, SDG 16.
- Batas pengumpulan: 18 Desember 2026, 23.59 WIB. Target tim: submit 17 Desember.
- Yang dikumpulkan: link web yang sudah di-hosting, repo GitHub (monorepo), video demo.
- Produk: website 3D interaktif yang membuat keputusan intervensi harga pangan bisa dilihat, diuji, dan dipertanggungjawabkan.
- 3D adalah konsep inti dan wajib. Setiap fitur inti punya wujud di peta 3D. Jangan menggantinya dengan peta atau dashboard 2D.
- Urutan prioritas: berjalan tanpa error > 3D sebagai panggung utama > hubungan jelas dengan SDG 16 > desain > jumlah fitur.

## Stack (jangan ditambah tanpa persetujuan tim)
- Next.js (App Router), React, TypeScript strict, Tailwind CSS.
- UI & Animasi: lucide-react, framer-motion (disetujui tim untuk gaya Tropical Explorer).
- 3D: three, @react-three/fiber, @react-three/drei.
- Server: Route Handlers atau Server Actions di Next.js. Tidak ada server terpisah.
- Database: Supabase PostgreSQL, hanya untuk catatan keputusan.
- Validasi: Zod. Grafik: Recharts. State bersama: Zustand. Test: Vitest.
- Hosting: Vercel.
- Dilarang: Hono, service Python, MySQL, Socket.IO, website builder, template dashboard jadi.

## Struktur dan pembagian kerja
```
app/                  halaman dan API
components/scene/     semua kode 3D                         (Jalur A)
components/ui/        komponen antarmuka                    (Jalur A)
components/keputusan/ antarmuka Rapor Keputusan             (Jalur B)
lib/data/             pembaca data                          (Jalur B)
lib/model/            prakiraan, peringatan, simulasi + test (Jalur B)
lib/types.ts          kontrak bersama (ubah hanya atas persetujuan kedua jalur)
data/raw/             unduhan asli, tidak diedit            (Jalur B)
data/snapshot/        JSON bersih yang dipakai aplikasi     (Jalur B)
public/geo/           GeoJSON yang sudah disederhanakan     (Jalur A)
scripts/              pembersih data                        (Jalur B)
docs/                 PRD, sumber data, metodologi
```
Pekerjaan di `app/` disebut jelas di tiap tugas. Jika perlu mengubah folder jalur lain, berhenti dan sampaikan.

## Kejujuran data (tidak boleh dilanggar)
1. Setiap angka yang tampil punya label status: `AKTUAL`, `PREDIKSI`, `SIMULASI`, `ASUMSI`, atau `CONTOH`.
2. Setiap angka AKTUAL menampilkan sumber dan tanggal data.
3. Jangan mengarang harga, produksi, konsumsi, elastisitas, tarif, HET/HAP, atau regulasi. Jika tidak ada, tampilkan "Data tidak tersedia" dan catat di `docs/DATA_SOURCES.md`.
4. Jangan menyebut rumus atau aturan biasa sebagai "AI". Sebut nama metodenya.
5. Catatan keputusan buatan tim selalu berlabel CONTOH. Jangan tampilkan seolah tindakan pemerintah sungguhan.
6. Footer menyatakan ini karya mahasiswa, bukan situs resmi pemerintah. Jangan memakai logo instansi.

## Cara kerja agen
- Mulai tiap tugas dengan rencana singkat: file yang disentuh, langkah, cara menguji. Tunggu persetujuan untuk perubahan besar.
- Satu fase per percakapan. Jangan melompat ke fase berikutnya.
- Setelah selesai: jalankan `npm run lint`, `npx tsc --noEmit`, `npm run build`, lalu buka halamannya di browser dan cek console. Laporkan hasil apa adanya.
- Jika gagal atau belum selesai, katakan. Jangan membuat tombol, grafik, atau hasil palsu agar terlihat jadi.
- Jika tidak yakin soal API sebuah paket, cek dokumentasi versi yang terpasang.
- Jangan commit `.env*`. Service role key hanya dipakai di server.
- Jangan menghapus isi `data/raw/` dan jangan reset database tanpa izin.
- Commit kecil dengan pesan jelas. Kode harus bisa dijelaskan anggota tim saat penjurian.

## 3D dan performa
- Komponen 3D hanya di client (`dynamic` dengan `ssr: false`) dan di-lazy-load.
- Peta berasal dari GeoJSON asli, bukan bentuk karangan. Sederhanakan geometri (target file < 1 MB).
- Opsi A GLB (disetujui tim): model `.glb` buatan sendiri (Blockbench/Blender) diperbolehkan khusus untuk karakter Explorer, kendaraan (truk/kapal), bangunan (gudang/pasar/mercusuar), dan pohon (`< 600 KB` total di `public/models/`, `< 1.500 triangles` per aset) dengan `InstancedMesh` untuk objek berulang serta fallback geometri prosedural.
- Panggung 3D mendukung **Mode 3rd-POV Karakter** (karakter berjalan/berperahu antar pulau) dan **Mode Kamera Orbit** (`frameloop="demand"` saat diam). Selalu pakai `dpr={[1, 1.5]}`.
- Target: lancar di laptop biasa dengan grafis terintegrasi.
- Selalu ada alternatif 2D (tabel provinsi) untuk HP lemah, keyboard, pembaca layar, atau WebGL gagal.
- Hormati `prefers-reduced-motion`.

## Desain (Tropical Explorer Light Theme)
- Tema default terang (light theme) bergaya eksplorasi kepulauan tropis yang ramah dan cerah (hindari dark navy command center).
- Warna utama: latar Tropical Cream `#F7FBEA`, kartu Pure White `#FFFFFF`, merek Leaf Green `#8ED081`, aksi utama Island Green `#42B883`, sorotan Sunshine Yellow `#FFCF56`, peringatan/siaga Tropical Coral `#FF8A65`, laut & peta Ocean Sky `#65B9E8`, tanpa data `#94A3B8`.
- Warna pendukung: teks utama Deep Forest `#285943`, teks sekunder Soft Forest `#527C63`, sukses Pale Mint `#DDF2D7`, info Soft Blue `#E1F3FF`, waspada Pale Yellow `#FFF2C7`, risiko Soft Coral `#FFE5DC`, analitik Lavender `#C9BEFF`.
- Risiko tidak dibedakan hanya dengan warna. Tambahkan teks dan ikon.
- Bahasa antarmuka: Indonesia sederhana (dengan istilah Explorer/Misi yang ramah). Format Rupiah dan tanggal Indonesia.
- Hindari gradien berlebihan, glassmorphism buram, dan animasi berat yang mengganggu performa. Hormati `prefers-reduced-motion`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
