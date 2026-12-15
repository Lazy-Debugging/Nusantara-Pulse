import type {
  HasilSimulasi,
  Komoditas,
  Prakiraan,
  RingkasanProvinsi,
  Risiko,
  Skenario,
  TitikHarga,
} from '@/lib/types';
import { DAFTAR_KOMODITAS } from '@/lib/format';
import { evaluasiPeringatan } from '@/lib/model/peringatan';
import {
  buatPrakiraanDariDeret,
  ujiBergulirKomoditas,
  type HasilUjiBergulir,
} from '@/lib/model/prakiraan';
import { simulasikanMurni, type OpsiSimulasi } from '@/lib/model/simulasi';
import metadataJson from '@/data/snapshot/metadata.json';
import provinsiMapJson from '@/data/snapshot/provinsi-map.json';
import acuanJson from '@/data/snapshot/acuan.json';
import hargaBerasJson from '@/data/snapshot/harga-beras.json';
import hargaDagingAyamJson from '@/data/snapshot/harga-daging-ayam.json';
import hargaDagingSapiJson from '@/data/snapshot/harga-daging-sapi.json';
import hargaTelurAyamJson from '@/data/snapshot/harga-telur-ayam.json';
import hargaBawangMerahJson from '@/data/snapshot/harga-bawang-merah.json';
import hargaBawangPutihJson from '@/data/snapshot/harga-bawang-putih.json';
import hargaCabaiMerahJson from '@/data/snapshot/harga-cabai-merah.json';
import hargaCabaiRawitJson from '@/data/snapshot/harga-cabai-rawit.json';
import hargaMinyakGorengJson from '@/data/snapshot/harga-minyak-goreng.json';
import hargaGulaPasirJson from '@/data/snapshot/harga-gula-pasir.json';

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
  daging_ayam: hargaDagingAyamJson as SnapshotHargaFile,
  daging_sapi: hargaDagingSapiJson as SnapshotHargaFile,
  telur_ayam: hargaTelurAyamJson as SnapshotHargaFile,
  bawang_merah: hargaBawangMerahJson as SnapshotHargaFile,
  bawang_putih: hargaBawangPutihJson as SnapshotHargaFile,
  cabai_merah: hargaCabaiMerahJson as SnapshotHargaFile,
  cabai_rawit: hargaCabaiRawitJson as SnapshotHargaFile,
  minyak_goreng: hargaMinyakGorengJson as SnapshotHargaFile,
  gula_pasir: hargaGulaPasirJson as SnapshotHargaFile,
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
  const result = {} as Record<
    Komoditas,
    { horizon7: HasilUjiBergulir; horizon14: HasilUjiBergulir }
  >;
  for (const kom of DAFTAR_KOMODITAS) {
    result[kom] = {
      horizon7: getEvaluasiPrakiraan(kom, 7),
      horizon14: getEvaluasiPrakiraan(kom, 14),
    };
  }
  return result;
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
 * Mensimulasikan skenario intervensi harga pangan menggunakan fungsi murni (PRD 5.3).
 * Mengambil angka konsumsi resmi dari data/snapshot/acuan.json jika tersedia,
 * atau memakai nilai fallback berlabel ASUMSI jika belum tersedia.
 */
export function simulasikan(skenario: Skenario, opsi?: OpsiSimulasi): HasilSimulasi {
  if (opsi) {
    return simulasikanMurni(skenario, opsi);
  }
  const konsumsiResmi = ACUAN.konsumsiTon14Hari[skenario.komoditas]?.[skenario.provinsiId];
  if (konsumsiResmi !== undefined) {
    return simulasikanMurni(skenario, {
      konsumsiPeriodeTon: konsumsiResmi,
      sumberKonsumsi: ACUAN.sumber ?? 'acuan.json',
    });
  }
  return simulasikanMurni(skenario);
}
