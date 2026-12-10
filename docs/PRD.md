# PRD: NUSANTARA PULSE

Tagline: **Lihat gejolaknya, uji pilihannya, tagih keputusannya.**

## 1. Masalah dan posisi
Data harga pangan sudah dipantau pemerintah (Panel Harga Badan Pangan Nasional, PIHPS Bank Indonesia, SP2KP Kementerian Perdagangan). Yang ingin dijawab produk ini bukan "berapa harganya", tetapi:
1. Daerah mana yang perlu diperhatikan sekarang, dan mengapa ditandai?
2. Pilihan tindakan apa yang ada, dengan perkiraan dampak, biaya, dan asumsinya?
3. Apa yang diputuskan, alasannya apa, dan apakah hasilnya sesuai perkiraan?

Hubungan dengan SDG 16:
- 16.6 institusi yang efektif, akuntabel, transparan: setiap peringatan dan keputusan meninggalkan jejak.
- 16.7 pengambilan keputusan yang responsif: peringatan yang belum ditindaklanjuti terlihat beserta umurnya.
- 16.10 akses publik atas informasi: data, metode, dan keterbatasan terbuka.

Produk ini prototipe pendukung keputusan. Ia tidak memutuskan apa pun secara otomatis dan bukan pengganti sistem pemerintah.

## 2. Pengguna
- **Analis daerah (peran demo):** membaca peringatan, membandingkan skenario, mencatat keputusan.
- **Warga (tanpa login):** melihat peta, catatan keputusan, dan metodologi.

## 3. Cakupan MVP
Komoditas: beras, cabai merah, bawang merah. Satu varian per komoditas, mengikuti penamaan PIHPS.
Prakiraan: 7 dan 14 hari.

### 3D adalah konsep inti
- `/peta` adalah panggung utama: satu kanvas 3D layar penuh, panel menumpang di atasnya.
- Peringatan, Mesin Waktu, simulasi, dan status keputusan semuanya punya wujud di peta 3D. Grafik dan form hanya pendamping.
- Pengunjung dapat menjelajah dengan **Mode 3rd-POV Karakter** (karakter penjelajah berjalan/berperahu mendatangi tiap pulau provinsi) maupun **Mode Kamera Orbit** (pantau seluruh Nusantara dari atas).
- Truk, kapal, gudang, pasar, mercusuar, pohon, dan karakter dapat memakai model `.glb` low-poly buatan tim sendiri (Blockbench/Blender, `< 600 KB` total, `InstancedMesh`) dengan fallback geometri prosedural di kode, sementara bentuk 38 provinsi wajib dari GeoJSON.

Urutan pengerjaan 3D, setiap tingkat harus stabil sebelum lanjut:
1. Selambatnya 12 Desember: peta provinsi, warna dan tinggi risiko, hover, klik, kamera terbang ke provinsi.
2. Selambatnya 14 Desember: animasi tinggi saat tanggal digeser, perbandingan sebelum dan sesudah intervensi, garis rute.
3. Selambatnya 15 Desember: truk dan kapal bergerak, penanda gudang, pasar, dan status keputusan.

### P0 (wajib jadi)
**F1. Peta 3D Indonesia** (`/peta`)
- Provinsi di-extrude dari GeoJSON. Warna = tingkat risiko. Tinggi = selisih harga terhadap median 30 hari.
- Orbit, zoom, pan, hover (tooltip), klik (kamera terbang ke provinsi dan panel terbuka), tombol reset kamera.
- Pilihan komoditas. Legenda. Alternatif tabel 2D.
- Provinsi tanpa data berwarna abu-abu dengan teks "Data tidak tersedia".

**F2. Mesin Waktu** (di `/peta`)
- Slider tanggal pada data historis. Tinggi dan warna provinsi beranimasi mengikuti tanggal.
- Pada tanggal terpilih, prakiraan hanya memakai data sampai tanggal itu.
- Tombol "Tampilkan yang sebenarnya terjadi" menumpuk harga aktual di atas prakiraan.

**F3. Panel provinsi**
- Harga terakhir, perubahan 7 hari, grafik riwayat + prakiraan (7/14 hari) + rentang, memakai metode statistik teruji berlabel `PREDIKSI`.
- "Mengapa ditandai": tampilkan aturan yang terpicu beserta angkanya.
- Asisten Penjelasan (LLM server opsional): merangkum angka aktual/prakiraan dan opsi intervensi secara bahasa alami menggunakan API Gemini/OpenAI jika kunci server dikonfigurasi, tanpa mengarang angka baru.

**F4. Simulator intervensi** (mode di `/peta`, bukan halaman terpisah)
- Pilihan: tanpa tindakan, Gerakan Pangan Murah (GPM), Fasilitasi Distribusi Pangan (FDP), penyaluran SPHP (hanya beras).
- Parameter bisa diubah: volume (ton), daerah asal (FDP), elastisitas, tarif angkut.
- Bandingkan maksimal 3 skenario: rentang perubahan harga, biaya, waktu, jarak, asumsi, risiko.
- Provinsi tujuan menampilkan pilar "sebelum" (padat) dan "sesudah" (transparan, berlabel SIMULASI).
- FDP digambar sebagai garis lengkung dari gudang asal ke pasar tujuan, dengan truk (satu pulau) atau kapal (antar pulau) bergerak di atasnya. Beri keterangan "rute ilustrasi, bukan jalur jalan atau laut sebenarnya".

**F5. Rapor Keputusan** (`/keputusan`)
- Alur status: ditinjau, diputuskan, dilaksanakan, dievaluasi.
- Isi: peringatan pemicu, skenario terpilih, alasan wajib diisi, perkiraan, hasil, riwayat perubahan.
- Riwayat hanya bertambah. Entri lama tidak diedit.
- Hasil aktual = perubahan harga yang tercatat di data setelah tanggal keputusan. Tampilkan keterangan bahwa ini bukan bukti dampak tindakan.
- Publik bisa membaca. Menulis hanya lewat peran demo. Semua catatan berlabel CONTOH.
- Peringatan siaga tanpa catatan keputusan tampil sebagai "Belum ditindaklanjuti" beserta jumlah harinya.
- Di peta 3D, provinsi tersebut diberi penanda. Setiap catatan punya tombol "Lihat di peta".

**F6. Data dan Metodologi** (`/metodologi`)
- Sumber, tanggal unduh, rumus, hasil uji prakiraan, asumsi, keterbatasan.

**F7. Beranda** (`/`)
- Pratinjau peta 3D, satu kalimat masalah, satu tombol utama ke peta, tiga langkah cara pakai.
- Tombol "Coba sebagai analis" tanpa pendaftaran.

### P1 (hanya jika P0 selesai sebelum 15 Desember)
- Tur terpandu 60 detik untuk juri.
- Ekspor catatan keputusan ke PDF.
- Komoditas tambahan.

### Tidak dikerjakan
Model Python, anomaly detection berbasis ML, optimisasi, data cuaca, lapisan produksi dan stok, aset 3D komersial/berhak cipta pihak ketiga, multiplayer, aplikasi mobile.

## 4. Data
- Harga: PIHPS Nasional, Bank Indonesia, https://www.bi.go.id/hargapangan (pasar tradisional, tingkat provinsi, hari kerja). Pakai tombol Download atau satu skrip pengambilan sekali jalan dengan jeda antar permintaan. Baca ketentuan pemakaiannya dan cantumkan sumber.
- Aplikasi membaca `data/snapshot/*.json`, bukan memanggil situs sumber saat dipakai pengguna. Tampilkan "Data per <tanggal>".
- Peta: GeoJSON 38 provinsi dengan lisensi yang sudah diperiksa. Catat asalnya.
- Buat tabel pemetaan ID provinsi PIHPS ke kode provinsi BPS. Jumlah provinsi PIHPS bisa kurang dari 38; jangan mengisi sendiri yang kosong.
- Hari libur dan data kosong tidak diisi dengan angka karangan.
- HET/HAP dan konsumsi per provinsi: diisi tim dari dokumen resmi ke `data/snapshot/acuan.json` beserta sumbernya. Jika belum ada, aturan terkait nonaktif.

## 5. Metode
### 5.1 Peringatan (ambang adalah ASUMSI tim, tampilkan di halaman metodologi)
- `selisih = (harga_terakhir - median_30_hari) / median_30_hari`
- siaga: selisih >= 10%, atau harga di atas HET/HAP jika datanya ada
- waspada: selisih >= 5%
- normal: selain itu
- tanpa_data: data terakhir lebih tua dari 7 hari atau tidak ada

### 5.2 Prakiraan
- Bandingkan tiga metode: naif (harga terakhir), rata-rata bergerak, exponential smoothing dengan tren teredam.
- Pilih berdasarkan uji bergulir (rolling-origin) per komoditas dan horizon.
- Tampilkan MAPE metode terpilih dan MAPE naif. Jika tidak lebih baik dari naif, katakan.
- Rentang: persentil 10 sampai 90 dari galat uji bergulir.
- Wajib ada test yang membuktikan prakiraan tanggal T tidak memakai data setelah T.

### 5.3 Simulasi (model ilustratif, belum divalidasi)
- `perubahan_harga_% = -(tambahan_pasokan / konsumsi_periode) / |elastisitas| * 100`
- Hitung tiga elastisitas (rendah, tengah, tinggi) sehingga hasilnya berupa rentang.
- `biaya_angkut = volume_ton * jarak_km * tarif_per_ton_km`
- Jarak adalah garis lurus (haversine) dan diberi label demikian, bukan jarak jalan.
- Daerah asal kandidat FDP = provinsi dengan harga jauh di bawah rata-rata. Ini pendekatan dari harga, bukan bukti surplus stok. Tulis begitu di antarmuka.
- Nilai elastisitas, konsumsi, tarif, dan kecepatan berlabel ASUMSI kecuali ada sumbernya.
- Batasi volume agar tambahan pasokan tidak melebihi konsumsi periode. Tolak input negatif.

## 6. Kontrak tipe (`lib/types.ts`)
```ts
export type StatusData = 'AKTUAL' | 'PREDIKSI' | 'SIMULASI' | 'ASUMSI' | 'CONTOH';
export type Komoditas = 'beras' | 'cabai_merah' | 'bawang_merah';
export type Risiko = 'normal' | 'waspada' | 'siaga' | 'tanpa_data';
export type JenisTindakan = 'tanpa_tindakan' | 'gpm' | 'fdp' | 'sphp';

export interface RingkasanProvinsi {
  provinsiId: string; // kode BPS
  nama: string;
  komoditas: Komoditas;
  harga: number | null;
  tanggal: string | null; // YYYY-MM-DD
  perubahan7h: number | null;
  selisihMedian30h: number | null;
  risiko: Risiko;
  alasan: string[];
}

export interface TitikHarga { tanggal: string; harga: number }

export interface Prakiraan {
  horizon: 7 | 14;
  metode: string;
  mape: number;
  mapeNaif: number;
  titik: { tanggal: string; harga: number; bawah: number; atas: number }[];
}

export interface Skenario {
  jenis: JenisTindakan;
  provinsiId: string;
  komoditas: Komoditas;
  tanggal: string;
  volumeTon: number;
  asalProvinsiId?: string;
  elastisitas: { rendah: number; tengah: number; tinggi: number };
  tarifPerTonKm: number;
}

export interface HasilSimulasi {
  perubahanHargaPersen: { rendah: number; tengah: number; tinggi: number } | null;
  biayaRupiah: number | null;
  jarakKm: number | null;
  waktuHari: number | null;
  asumsi: string[];
  risiko: string[];
}

export interface CatatanKeputusan {
  id: string;
  skenario: Skenario;
  hasil: HasilSimulasi;
  hasilAktualPersen: number | null;
  alasan: string;
  status: 'ditinjau' | 'diputuskan' | 'dilaksanakan' | 'dievaluasi';
  label: 'CONTOH';
  dibuatPada: string;
  riwayat: { waktu: string; status: string; catatan: string }[];
}
```
Fungsi yang disediakan Jalur B:
`getRingkasan(komoditas, tanggal)`, `getDeret(provinsiId, komoditas)`, `getPrakiraan(provinsiId, komoditas, tanggal, horizon)`, `simulasikan(skenario)`.
Selama belum jadi, Jalur A memakai fixture berlabel CONTOH dengan tipe yang sama.

## 7. Selesai jika
- [ ] Orang baru bisa membuka link, memilih provinsi, menjalankan simulasi, dan mencatat keputusan tanpa bantuan.
- [ ] Tidak ada error di console pada alur tersebut.
- [ ] Semua tombol berfungsi. Ada tampilan loading, error, dan kosong.
- [ ] Setiap angka punya label status.
- [ ] Peta 3D lancar di laptop biasa, dan tabel 2D bisa dipakai di HP.
- [ ] Alur dari peringatan sampai keputusan bisa diikuti lewat peta 3D.
- [ ] Penulisan keputusan divalidasi di server.
- [ ] README berisi cara menjalankan, arsitektur, sumber data, dan penjelasan jujur tentang penggunaan AI dalam pengerjaan.
