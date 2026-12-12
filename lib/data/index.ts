import type {
  HasilSimulasi,
  Komoditas,
  Prakiraan,
  RingkasanProvinsi,
  Risiko,
  Skenario,
  TitikHarga,
} from '@/lib/types';
import { buatSimulasiFixture } from '@/lib/data/fixtures';
import { evaluasiPeringatan } from '@/lib/model/peringatan';
import {
  buatPrakiraanDariDeret,
  ujiBergulirKomoditas,
  type HasilUjiBergulir,
} from '@/lib/model/prakiraan';
import metadataJson from '@/data/snapshot/metadata.json';
import provinsiMapJson from '@/data/snapshot/provinsi-map.json';
import acuanJson from '@/data/snapshot/acuan.json';
import hargaBerasJson from '@/data/snapshot/harga-beras.json';
import hargaCabaiMerahJson from '@/data/snapshot/harga-cabai-merah.json';
import hargaBawangMerahJson from '@/data/snapshot/harga-bawang-merah.json';

interface SnapshotHargaFile {
  komoditas: Komoditas;
  varianPihps: string;
  sumber: string;
  urlSumber: string;
  tanggalUnduh: string;
  tanggalMulai: string;
  tanggalAkhir: string;
  jumlahHariKerja: number;
  nasional: TitikHarga[];
  provinsi: Record<string, TitikHarga[]>;
}

interface ProvinsiMapEntry {
  provinsiId: string;
  nama: string;
  pihpsNama: string | null;
}

interface AcuanFile {
  sumber: string | null;
  tanggalDiperbarui: string | null;
  catatan: string;
  hetHap: Partial<Record<Komoditas, number>>;
  konsumsiTon14Hari: Partial<Record<Komoditas, Record<string, number>>>;
}

const SNAPSHOT_BY_KOMODITAS: Record<Komoditas, SnapshotHargaFile> = {
  beras: hargaBerasJson as SnapshotHargaFile,
  cabai_merah: hargaCabaiMerahJson as SnapshotHargaFile,
  bawang_merah: hargaBawangMerahJson as SnapshotHargaFile,
};

const PROVINSI_LIST = provinsiMapJson as ProvinsiMapEntry[];
const ACUAN = acuanJson as AcuanFile;

const URUTAN_RISIKO: Record<Risiko, number> = {
  siaga: 0,
  waspada: 1,
  normal: 2,
  tanpa_data: 3,
};

const cacheUjiBergulir = new Map<string, HasilUjiBergulir>();

export function getMetadataSnapshot() {
  return metadataJson;
}

export function getTanggalTersedia(komoditas: Komoditas = 'cabai_merah'): string[] {
  const snap = SNAPSHOT_BY_KOMODITAS[komoditas];
  return snap.nasional.map((t) => t.tanggal);
}

export function getEvaluasiPrakiraan(
  komoditas: Komoditas,
  horizon: 7 | 14,
): HasilUjiBergulir {
  const key = `${komoditas}:${horizon}`;
  const cached = cacheUjiBergulir.get(key);
  if (cached) return cached;

  const snap = SNAPSHOT_BY_KOMODITAS[komoditas];
  const hasil = ujiBergulirKomoditas(snap.provinsi, horizon);
  cacheUjiBergulir.set(key, hasil);
  return hasil;
}

export function getSemuaEvaluasiPrakiraan(): Record<
  Komoditas,
  { horizon7: HasilUjiBergulir; horizon14: HasilUjiBergulir }
> {
  return {
    beras: {
      horizon7: getEvaluasiPrakiraan('beras', 7),
      horizon14: getEvaluasiPrakiraan('beras', 14),
    },
    cabai_merah: {
      horizon7: getEvaluasiPrakiraan('cabai_merah', 7),
      horizon14: getEvaluasiPrakiraan('cabai_merah', 14),
    },
    bawang_merah: {
      horizon7: getEvaluasiPrakiraan('bawang_merah', 7),
      horizon14: getEvaluasiPrakiraan('bawang_merah', 14),
    },
  };
}

/**
 * Mengembalikan ringkasan 38 provinsi (kode BPS) untuk komoditas dan tanggal acuan tertentu
 * dari data snapshot PIHPS Nasional Bank Indonesia (berlabel AKTUAL; 4 DOB Papua -> tanpa_data).
 */
export function getRingkasan(
  komoditas: Komoditas,
  tanggal?: string,
): RingkasanProvinsi[] {
  const snap = SNAPSHOT_BY_KOMODITAS[komoditas];
  const tanggalAcuan = tanggal ?? snap.tanggalAkhir;
  const hetHap = ACUAN.hetHap[komoditas] ?? null;

  const hasil = PROVINSI_LIST.map((prov) => {
    const deret = snap.provinsi[prov.provinsiId] ?? [];
    return evaluasiPeringatan({
      provinsiId: prov.provinsiId,
      nama: prov.nama,
      komoditas,
      deret,
      tanggalAcuan,
      hetHap,
      alasanTanpaDataKhusus:
        prov.pihpsNama === null
          ? 'Data tidak tersedia di PIHPS Nasional (provinsi pemekaran belum dipisahkan dalam survei PIHPS).'
          : undefined,
    });
  });

  return hasil.sort(
    (a, b) =>
      URUTAN_RISIKO[a.risiko] - URUTAN_RISIKO[b.risiko] || a.nama.localeCompare(b.nama, 'id'),
  );
}

/**
 * Mengembalikan deret waktu harga historis AKTUAL (PIHPS Nasional) untuk satu provinsi dan komoditas.
 * Mengembalikan array kosong untuk provinsi tanpa data (mis. 4 provinsi pemekaran Papua).
 */
export function getDeret(
  provinsiId: string,
  komoditas: Komoditas,
): TitikHarga[] {
  const snap = SNAPSHOT_BY_KOMODITAS[komoditas];
  const deret = snap.provinsi[provinsiId];
  if (!deret) return [];
  return deret.map((t) => ({ tanggal: t.tanggal, harga: t.harga }));
}

/**
 * Mengembalikan prakiraan harga 7 atau 14 hari kerja mulai dari tanggal referensi,
 * dengan HANYA memakai data <= tanggal (teruji bebas kebocoran masa depan) dan
 * metode terbaik dari uji bergulir (rolling-origin) per komoditas & horizon.
 */
export function getPrakiraan(
  provinsiId: string,
  komoditas: Komoditas,
  tanggal: string,
  horizon: 7 | 14,
): Prakiraan {
  const deret = getDeret(provinsiId, komoditas);
  const evaluasi = getEvaluasiPrakiraan(komoditas, horizon);
  return buatPrakiraanDariDeret(deret, tanggal, horizon, evaluasi);
}

/**
 * Mensimulasikan skenario intervensi harga pangan.
 * Fungsi murni simulasi lengkap + test batas tepi dikerjakan pada Jalur B2.
 */
export function simulasikan(skenario: Skenario): HasilSimulasi {
  return buatSimulasiFixture(skenario);
}
