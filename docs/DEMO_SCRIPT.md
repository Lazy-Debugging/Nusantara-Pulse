# Naskah Video Demo NUSANTARA PULSE (Durasi 3 Menit 45 Detik)

- **Target lomba:** Web Application Competition TECHCOMFEST 2027 — Sub-tema 1 *Smart Governance & Public Service* (SDG 16)
- **URL yang direkam:** `https://nusantara-pulse-pi.vercel.app` (resolusi 1920×1080, 60fps, zoom browser 100%)
- **Alur wajib:** Mengikuti persis urutan Prompt C (*Beranda → Peta 3D → Cabai Merah → Provinsi Siaga → Mesin Waktu → Tampilkan Kejadian Sebenarnya → Simulasikan 3 Skenario → Catat Keputusan → Rapor Keputusan → Metodologi*).
- **Prinsip narasi:** Jujur soal label data (`AKTUAL`, `PREDIKSI`, `SIMULASI`, `ASUMSI`, `CONTOH`), tidak menyebut rumus statistik sebagai "AI", dan menegaskan ini karya mahasiswa (bukan situs resmi pemerintah).

---

## Persiapan Sebelum Merekam (Checklist 1 Menit)
1. Buka tab bersih (mode Incognito/Guest agar cookie `Peran Demo Analis` mulai dari kondisi nonaktif).
2. Pastikan suara latar peta dimatikan/pelan agar tidak menutupi narasi mikrofon.
3. Siapkan kalimat alasan yang akan diketik saat demo Rapor Keputusan (minimal 15 karakter), misalnya:
   > `"Uji demo video: pasokan antarwilayah FDP untuk meredam lonjakan harga Cabai Merah di atas ambang Siaga."`
4. Siapkan satu provinsi Siaga Cabai Merah yang belum tercatat di Rapor Keputusan (misalnya **Daerah Istimewa Yogyakarta** atau **DKI Jakarta**) agar aksi simpan baru berjalan mulus dan terlihat nyata di antrean.

---

## Rincian Adegan & Narasi (0:00 – 3:45)

### Babak 1 — Masalah Publik & Beranda 3D (0:00 – 0:30)
- **Visual di layar:**
  - Mulai di `https://nusantara-pulse-pi.vercel.app/`.
  - Tampilkan tagline hero: *"Pantau tren harganya, baca prediksinya, ratain pasokannya."* beserta badge `AKTUAL` (`PIHPS BI per 11 Desember 2026`) dan 3 angka KPI (`10 Komoditas PIHPS`, `38 Provinsi 3D`, `10 Siaga Cabai`).
  - Gulir perlahan melewati Babak 1 (*Lihat Gejolaknya — Sumatera Barat Siaga*), Babak 2 (*Uji Pilihannya — busur & kapal 3D FDP*), dan Babak 3 (*Tagih Keputusannya — pin status keputusan SDG 16*).
  - Klik tombol **Buka Peta 3D** untuk memperlihatkan transisi kamera langsung menukik mulus ke panggung peta 3D tanpa kedipan.
- **Narasi (VO):**
  > "Saat harga cabai atau beras melonjak di satu provinsi, publik sering hanya melihat berita akhirnya—tanpa tahu mengapa daerah itu ditandai siaga, opsi apa yang diuji sebelum kebijakan diambil, dan apakah peringatan itu benar-benar ditindaklanjuti. Kami membangun **NUSANTARA PULSE**, prototipe karya mahasiswa berbasis peta 3D Indonesia yang mendukung **SDG 16** agar keputusan intervensi harga pangan bisa **dilihat, diuji, dan dipertanggungjawabkan**. Mari kita masuk langsung ke peta 3D Nusantara."

---

### Babak 2 — Jelajah Peta 3D, Pilih Cabai Merah, & Provinsi Siaga (0:30 – 1:05)
- **Visual di layar:**
  - Modal panduan muncul otomatis: **"Halo Explorer! Mau cari komoditas apa?"** menampilkan 10 komoditas PIHPS beserta jumlah provinsi Siaga aktual dan 3 langkah *How-To Guide*.
  - Klik **Cabai Merah (10 Siaga)** lalu klik **Mulai Jelajah Cabai Merah**.
  - Gerakkan karakter penjelajah sebentar dengan `WASD` (memperlihatkan karakter berjalan di pulau dan berubah menjadi perahu saat melintasi laut), lalu klik ikon **Cari (🔍)** di kanan atas untuk menunjukkan akses cepat 38 provinsi (termasuk provinsi kecil seperti DKI Jakarta & DIY).
  - Pilih satu provinsi **Siaga** (misalnya **Daerah Istimewa Yogyakarta** atau **DKI Jakarta**) hingga panel detail terbuka.
- **Narasi (VO):**
  > "Begitu masuk ke peta 3D, pengguna langsung disambut panduan singkat dan pilihan 10 komoditas strategis dari **PIHPS Bank Indonesia**—data harga **AKTUAL** dari 12 Juni sampai 11 Desember 2026. Kita pilih **Cabai Merah** yang sedang memiliki 10 provinsi berstatus Siaga. Di sini, peta 3D bukan sekadar hiasan: tinggi dan warna setiap provinsi berasal dari GeoJSON asli 38 provinsi yang langsung menandakan tekanan harga. Pengguna bisa menjelajah dengan karakter 3rd-POV atau melompat cepat lewat fitur pencarian, termasuk ke provinsi kecil seperti DKI Jakarta atau DIY. Sekarang kita buka salah satu provinsi **Siaga**."

---

### Babak 3 — Mesin Waktu & Kejujuran Prakiraan (1:05 – 1:50)
- **Visual di layar:**
  - Tunjukkan kartu detail provinsi: harga terakhir (`AKTUAL · PIHPS BI`), selisih median 30 hari, kotak **Mengapa Ditandai** (`ASUMSI ambang tim`), serta grafik **Prakiraan Statistik** (`PREDIKSI`) lengkap dengan nama metode (`Naif`) dan angka `MAPE` vs `MAPE Naif`.
  - Klik ikon **Mesin Waktu (🕒)** di kanan atas (popover melayang rapi di atas panel).
  - Geser slider mundur sekitar 3 minggu ke **pertengahan November 2026** — tunjukkan tinggi dan warna peta 3D ikut berubah real-time mengikuti data `≤ tanggal T`.
  - Klik tombol **"Tampilkan yang Sebenarnya Terjadi"** — sorot garis oranye *Kejadian Sebenarnya (AKTUAL · PIHPS)* yang menumpuk di atas pita prakiraan.
  - Kembalikan slider ke **11 Desember 2026** dan tutup popover Mesin Waktu.
  - *(Opsional cepat 5 detik)* Klik **Buat Ringkasan Analisis** untuk memperlihatkan ringkasan teks bahasa alami dari Gemini LLM yang tetap tunduk pada data tampil.
- **Narasi (VO):**
  > "Pada panel provinsi, setiap angka diberi label status secara jujur: harga **AKTUAL** PIHPS, aturan pemicu berlabel **ASUMSI**, dan grafik prakiraan berlabel **PREDIKSI**. Untuk membuktikan prakiraan tidak mengintip data masa depan, kita buka **Mesin Waktu** dan mundurkan tanggal ke pertengahan November. Seluruh peta 3D dan prakiraan dihitung ulang hanya dari data sampai tanggal tersebut. Lalu saat kita klik **Tampilkan yang Sebenarnya Terjadi**, garis oranye harga aktual muncul di atas grafik prakiraan sehingga publik bisa menilai akurasinya secara langsung. Jika diperlukan, ringkasan teks opsional dari LLM juga tersedia untuk merangkum angka yang tampil tanpa mengarang data."

---

### Babak 4 — Simulator Kebijakan 3 Skenario di Peta 3D (1:50 – 2:35)
- **Visual di layar:**
  - Pindah ke tab **Simulator** pada panel provinsi Siaga tersebut (kamera otomatis beralih ke Orbit agar seluruh rute 3D terlihat lega).
  - Tunjukkan badge `SIMULASI` dan `ASUMSI`, lalu buka sebentar panel *"Ubah Asumsi Model"* (elastisitas, konsumsi 14H, tarif angkut) untuk menunjukkan transparansi parameter, dan tunjukkan tombol **SPHP** terkunci khusus Beras.
  - Simpan **3 skenario** ke perbandingan:
    1. **FDP (Distribusi Antar Wilayah)** — sorot di peta 3D: pilar koral (*Sebelum*) vs hijau transparan (*Sesudah*), busur kuning, kapal/truk 3D bergerak, gudang asal, pasar tujuan, plus catatan risiko & jarak garis lurus.
    2. **GPM (Pasar Murah)** — klik *Bandingkan Skenario (2/3)*.
    3. **Baseline (Tanpa Tindakan)** — klik *Bandingkan Skenario (3/3)*.
  - Klik kembali kartu **#1 FDP** di daftar perbandingan (menunjukkan form, metrik, dan rute 3D serentak tersinkron), lalu klik tombol hijau **"Catat Keputusan di Rapor →"**.
- **Narasi (VO):**
  > "Setelah melihat gejolaknya, pengambil kebijakan perlu menguji opsinya sebelum bertindak. Di tab **Simulator**, kita bisa membandingkan hingga **tiga skenario** berdampingan—di sini kita uji **FDP antar wilayah**, **GPM pasar murah**, dan **Tanpa Tindakan** sebagai pembanding. Perhatikan rute 3D dengan kapal distribusi serta pilar sebelum dan sesudah yang jelas berlabel **SIMULASI**. Semua asumsi seperti elastisitas dan tarif dibuka agar bisa diubah pengguna, lengkap dengan risiko pelaksanaannya, dan SPHP otomatis dikunci khusus untuk Beras. Setelah memilih skenario FDP terbaik, kita klik **Catat Keputusan di Rapor**."

---

### Babak 5 — Rapor Keputusan Append-Only & SDG 16 (2:35 – 3:15)
- **Visual di layar:**
  - Halaman `/keputusan` terbuka dengan **modal Catat Keputusan** sudah *pre-filled* penuh dari Simulator.
  - Klik **"Aktifkan Sekarang"** untuk mengaktifkan sesi **Peran Demo Analis** (cookie `HttpOnly` bertanda tangan di server), ketik alasan singkat (≥ 15 karakter), lalu klik **Simpan Catatan (CONTOH)**.
  - Modal menutup dan catatan baru langsung muncul di tab **Rapor & Riwayat** (tersimpan di Supabase PostgreSQL dengan RLS), lengkap dengan **Stepper 4 Tahap** (`Ditinjau → Diputuskan → Dilaksanakan → Dievaluasi`), perbandingan dampak simulasi vs harga tercatat setelah `T` (*bukan bukti kausal*), dan **Riwayat Perubahan Append-Only** yang tidak dapat diedit atau dihapus.
  - Klik sebentar tab **Siaga Belum Ditangani** untuk memperlihatkan antrean peringatan Siaga yang masih terbuka.
  - Klik **"Lihat di peta"** pada catatan baru → kembali ke `/peta` langsung menyorot provinsi tersebut dengan pin hijau status keputusan.
- **Narasi (VO):**
  > "Di halaman **Rapor Keputusan**, formulir sudah terisi otomatis dari hasil simulasi. Secara default publik hanya bisa membaca karena **Row Level Security** aktif di Supabase. Kita aktifkan **Peran Demo Analis**, tuliskan alasan keputusan yang wajib diisi, lalu simpan. Catatan berlabel **CONTOH** ini langsung tersimpan dengan stepper status dan **riwayat append-only**—artinya entri lama tidak bisa dihapus atau diubah diam-diam, mewujudkan prinsip akuntabilitas **SDG 16**. Tab di sebelahnya juga menampakkan provinsi Siaga yang belum ditindaklanjuti, dan tombol **Lihat di peta** langsung menghubungkannya kembali ke peta 3D."

---

### Babak 6 — Data & Metodologi + Penutup (3:15 – 3:45)
- **Visual di layar:**
  - Klik menu **Metodologi** di navbar atas (`/metodologi`).
  - Tunjukkan 4 KPI cepat dan klik cepat antar tab:
    - **Sumber & Label Data** (tunjukkan Kamus 5 Label Status Data dan catatan jujur 4 provinsi pemekaran Papua tanpa data PIHPS).
    - **Uji Prakiraan (MAPE)** (sorot kotak temuan jujur: metode **Naif** menang 19 dari 20 kombinasi komoditas × horizon, filter `7H` / `14H`).
    - **Simulasi & Batasan** (tunjukkan penafian bukan bukti kausal & status karya mahasiswa).
  - Akhiri dengan tampilan footer penafian dan kembali ke tagline.
- **Narasi (VO):**
  > "Terakhir, di halaman **Data & Metodologi**, kami membuka seluruh resep di balik aplikasi ini sesuai target **SDG 16.10**: mulai dari sumber resmi PIHPS Bank Indonesia, empat provinsi pemekaran Papua yang ditampilkan jujur tanpa data karangan, hingga hasil uji bergulir *rolling-origin* MAPE di mana metode **Naif** ternyata mengalahkan metode lebih kompleks pada 19 dari 20 pengujian—dan kami menampilkannya apa adanya tanpa klaim AI palsu. **NUSANTARA PULSE**—karya mahasiswa untuk TECHCOMFEST 2027: pantau tren harganya, baca prediksinya, ratain pasokannya. Terima kasih."

---

## Ringkasan Waktu
- **0:00 – 0:30** (30 dtk): Pembukaan & Beranda 3D
- **0:30 – 1:05** (35 dtk): Peta 3D, Panduan Komoditas, Cabai Merah, & Provinsi Siaga
- **1:05 – 1:50** (45 dtk): Detail Provinsi, Mesin Waktu, & Tampilkan Kejadian Sebenarnya
- **1:50 – 2:35** (45 dtk): Simulator 3 Skenario & Visualisasi 3D FDP
- **2:35 – 3:15** (40 dtk): Catat Keputusan → Rapor Keputusan Append-Only (SDG 16)
- **3:15 – 3:45** (30 dtk): Data & Metodologi + Penutup
- **Total: 3 menit 45 detik** (tepat di rentang 3–4 menit).
