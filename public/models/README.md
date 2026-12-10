# Panduan Aset GLB Buatan Tim (Opsi A — Blockbench / Blender)

Folder ini menyimpan model `.glb` low-poly buatan sendiri untuk memperkaya dunia **Tropical Explorer** tanpa membebani performa.

## Daftar File yang Didukung
Aktifkan statusnya di `components/scene/models/modelManifest.ts` setelah file `.glb` diletakkan di folder ini:

1. `karakter-presiden.glb` *(Terpasang — ukuran saat ini ~3,07 MB / ~29k tris; disarankan optimasi/decimate di Blender ke `< 1.500 tris` & `< 80 KB` sebelum rilis final)* — Karakter penjelajah 3rd-POV dengan node `badan`, `lengan_kiri`, `lengan_kanan`, `kaki_kiri`, `kaki_kanan` (menghadap `+Z`, pivot kaki di `Y = 0`).
2. `pohon-tropis.glb` — Pohon tropis bulat low-poly (pivot akar di `Y = 0`).
3. `gudang.glb` — Gudang/lumbung komoditas pangan (pivot dasar di `Y = 0`).
4. `pasar.glb` — Kios pasar rakyat beratap tropis (pivot dasar di `Y = 0`).
5. `mercusuar.glb` — Mercusuar penanda provinsi Siaga (pivot dasar di `Y = 0`).
6. `truk.glb` — Truk distribusi pangan untuk rute darat (menghadap `+Z`, pivot roda di `Y = 0`).
7. `kapal-nusantara.glb` *(Terpasang — ukuran saat ini ~3,02 MB / ~28,6k tris; disarankan optimasi/decimate di Blender ke `< 1.500 tris` & `< 80 KB` sebelum rilis final)* — Avatar kapal saat penjelajah menyeberangi laut (node `lambung`, `muatan`, `bendera`, menghadap `+Z`).

## Standar Teknis Wajib
- **Poligon**: `150 – 500 triangles` untuk pohon/mercusuar; `500 – 1.500 triangles` untuk karakter/truk/kapal/gudang/pasar.
- **Ukuran file**: `< 80 KB` per file `.glb`, total seluruh isi `public/models/` **`< 600 KB`**.
- **Warna/Material**: Gunakan *vertex color* atau 1 gambar palet kecil (`64×64 px`) sesuai palet Tropical Explorer (`#8ED081`, `#42B883`, `#FFCF56`, `#FF8A65`, `#65B9E8`, `#FFFFFF`, `#285943`). Hindari tekstur 2K/4K.
- **Tanpa Draco CDN eksternal**: Untuk file `< 80 KB`, ekspor `.glb` standar tanpa Draco sudah cepat dan tidak bergantung pada decoder eksternal. Jika memakai Draco, letakkan decoder lokal di `public/draco/`.
- **Transform**: *Apply Scale & Rotation* (`Ctrl+A` di Blender) sebelum ekspor `.glb`.
