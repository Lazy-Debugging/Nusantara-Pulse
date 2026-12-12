export type StatusData = 'AKTUAL' | 'PREDIKSI' | 'SIMULASI' | 'ASUMSI' | 'CONTOH';
export type Komoditas =
  | 'beras'
  | 'daging_ayam'
  | 'daging_sapi'
  | 'telur_ayam'
  | 'bawang_merah'
  | 'bawang_putih'
  | 'cabai_merah'
  | 'cabai_rawit'
  | 'minyak_goreng'
  | 'gula_pasir';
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

export interface TitikHarga {
  tanggal: string;
  harga: number;
}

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
