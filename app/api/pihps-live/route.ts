import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { Komoditas } from '@/lib/types';
import { getDeret } from '@/lib/data';
import { getTanggalHariIniWib } from '@/lib/format';
import { geserHariKalender } from '@/lib/model/peringatan';
import provinsiMapJson from '@/data/snapshot/provinsi-map.json';

interface ProvinsiMapEntry {
  provinsiId: string;
  nama: string;
  pihpsNama: string | null;
}

const PROVINSI_MAP = provinsiMapJson as ProvinsiMapEntry[];

const KOMODITAS_CAT_ID: Record<Komoditas, string> = {
  beras: 'cat_1',
  daging_ayam: 'cat_2',
  daging_sapi: 'cat_3',
  telur_ayam: 'cat_4',
  bawang_merah: 'cat_5',
  bawang_putih: 'cat_6',
  cabai_merah: 'cat_7',
  cabai_rawit: 'cat_8',
  minyak_goreng: 'cat_9',
  gula_pasir: 'cat_10',
};

const QuerySchema = z.object({
  komoditas: z.enum([
    'beras',
    'daging_ayam',
    'daging_sapi',
    'telur_ayam',
    'bawang_merah',
    'bawang_putih',
    'cabai_merah',
    'cabai_rawit',
    'minyak_goreng',
    'gula_pasir',
  ]),
  provinsiId: z.string().regex(/^\d{2}$/),
});

function parsePihpsDateToIso(label: string): string | null {
  const m = /^(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})$/.exec(label.trim());
  if (!m) return null;
  const dd = m[1]!.padStart(2, '0');
  const mm = m[2]!.padStart(2, '0');
  const yyyy = m[3]!;
  return `${yyyy}-${mm}-${dd}`;
}

function parsePihpsPrice(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const str = String(raw).trim();
  if (!str || str === '-' || str === '0') return null;
  const normalized = str.replace(/,/g, '').replace(/\s+/g, '');
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  const num = Math.round(Number(normalized));
  return Number.isFinite(num) && num > 0 ? num : null;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = QuerySchema.safeParse({
    komoditas: searchParams.get('komoditas'),
    provinsiId: searchParams.get('provinsiId'),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Parameter komoditas atau provinsiId tidak valid.' },
      { status: 400 },
    );
  }

  const { komoditas, provinsiId } = parsed.data;
  const prov = PROVINSI_MAP.find((p) => p.provinsiId === provinsiId);
  if (!prov) {
    return NextResponse.json(
      { error: `Kode provinsi BPS ${provinsiId} tidak dikenali.` },
      { status: 404 },
    );
  }

  const deretSnapshot = getDeret(provinsiId, komoditas);
  const terakhirSnapshot = deretSnapshot[deretSnapshot.length - 1] ?? null;

  if (!prov.pihpsNama) {
    return NextResponse.json({
      tersedia: false,
      mode: 'tanpa_data',
      statusData: null,
      sumber: 'PIHPS Nasional, Bank Indonesia',
      urlSumber: 'https://www.bi.go.id/hargapangan/TabelHarga/PasarTradisionalKomoditas',
      provinsiId,
      namaProvinsi: prov.nama,
      komoditas,
      hargaLive: null,
      tanggalLive: null,
      hargaSnapshot: terakhirSnapshot?.harga ?? null,
      tanggalSnapshot: terakhirSnapshot?.tanggal ?? null,
      selisihSnapshotRupiah: null,
      selisihSnapshotPersen: null,
      pesan:
        'Provinsi pemekaran Papua ini belum dipisahkan dalam survei PIHPS Nasional Bank Indonesia.',
      diambilPada: new Date().toISOString(),
    });
  }

  const endDate = getTanggalHariIniWib();
  const startDate = geserHariKalender(endDate, -14);
  const catId = KOMODITAS_CAT_ID[komoditas];

  const upstreamUrl =
    `https://www.bi.go.id/hargapangan/WebSite/TabelHarga/GetGridDataKomoditas` +
    `?price_type_id=1&comcat_id=${catId}&province_id=&regency_id=&showKota=false&showPasar=false&tipe_laporan=1` +
    `&start_date=${startDate}&end_date=${endDate}`;

  try {
    const res = await fetch(upstreamUrl, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'NUSANTARA-PULSE-TECHCOMFEST-Student-Project/1.0',
      },
      signal: AbortSignal.timeout(8_000),
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return NextResponse.json({
        tersedia: false,
        mode: 'snapshot_fallback',
        statusData: 'AKTUAL',
        sumber: 'PIHPS Nasional, Bank Indonesia (Snapshot Fallback)',
        urlSumber: 'https://www.bi.go.id/hargapangan/TabelHarga/PasarTradisionalKomoditas',
        provinsiId,
        namaProvinsi: prov.nama,
        komoditas,
        hargaLive: null,
        tanggalLive: null,
        hargaSnapshot: terakhirSnapshot?.harga ?? null,
        tanggalSnapshot: terakhirSnapshot?.tanggal ?? null,
        selisihSnapshotRupiah: null,
        selisihSnapshotPersen: null,
        pesan: `Portal PIHPS BI mengembalikan HTTP ${res.status}. Data snapshot resmi tetap digunakan.`,
        diambilPada: new Date().toISOString(),
      });
    }

    const json = (await res.json()) as { data?: Record<string, unknown>[] };
    const rows = Array.isArray(json.data) ? json.data : [];
    const targetRow = rows.find(
      (r) => String(r.name ?? '').trim().toLowerCase() === prov.pihpsNama!.toLowerCase(),
    );

    if (!targetRow) {
      return NextResponse.json({
        tersedia: false,
        mode: 'snapshot_fallback',
        statusData: 'AKTUAL',
        sumber: 'PIHPS Nasional, Bank Indonesia (Snapshot Fallback)',
        urlSumber: 'https://www.bi.go.id/hargapangan/TabelHarga/PasarTradisionalKomoditas',
        provinsiId,
        namaProvinsi: prov.nama,
        komoditas,
        hargaLive: null,
        tanggalLive: null,
        hargaSnapshot: terakhirSnapshot?.harga ?? null,
        tanggalSnapshot: terakhirSnapshot?.tanggal ?? null,
        selisihSnapshotRupiah: null,
        selisihSnapshotPersen: null,
        pesan: `Baris ${prov.nama} belum ditemukan pada respons PIHPS terbaru. Data snapshot resmi tetap digunakan.`,
        diambilPada: new Date().toISOString(),
      });
    }

    const titikTerbaru: { tanggal: string; harga: number }[] = [];
    for (const [key, val] of Object.entries(targetRow)) {
      const iso = parsePihpsDateToIso(key);
      if (!iso) continue;
      const harga = parsePihpsPrice(val);
      if (harga !== null) {
        titikTerbaru.push({ tanggal: iso, harga });
      }
    }
    titikTerbaru.sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    const latest = titikTerbaru[titikTerbaru.length - 1] ?? null;

    if (!latest) {
      return NextResponse.json({
        tersedia: false,
        mode: 'snapshot_fallback',
        statusData: 'AKTUAL',
        sumber: 'PIHPS Nasional, Bank Indonesia (Snapshot Fallback)',
        urlSumber: 'https://www.bi.go.id/hargapangan/TabelHarga/PasarTradisionalKomoditas',
        provinsiId,
        namaProvinsi: prov.nama,
        komoditas,
        hargaLive: null,
        tanggalLive: null,
        hargaSnapshot: terakhirSnapshot?.harga ?? null,
        tanggalSnapshot: terakhirSnapshot?.tanggal ?? null,
        selisihSnapshotRupiah: null,
        selisihSnapshotPersen: null,
        pesan: 'Belum ada pelaporan harga baru dalam 14 hari terakhir di portal PIHPS BI.',
        diambilPada: new Date().toISOString(),
      });
    }

    const hargaSnap = terakhirSnapshot?.harga ?? null;
    const selisihRp = hargaSnap !== null ? latest.harga - hargaSnap : null;
    const selisihPersen =
      hargaSnap !== null && hargaSnap > 0
        ? Math.round(((latest.harga - hargaSnap) / hargaSnap) * 1000) / 10
        : null;

    return NextResponse.json({
      tersedia: true,
      mode: 'live',
      statusData: 'AKTUAL',
      sumber: 'PIHPS Nasional, Bank Indonesia (Live)',
      urlSumber: 'https://www.bi.go.id/hargapangan/TabelHarga/PasarTradisionalKomoditas',
      provinsiId,
      namaProvinsi: prov.nama,
      komoditas,
      hargaLive: latest.harga,
      tanggalLive: latest.tanggal,
      hargaSnapshot: hargaSnap,
      tanggalSnapshot: terakhirSnapshot?.tanggal ?? null,
      selisihSnapshotRupiah: selisihRp,
      selisihSnapshotPersen: selisihPersen,
      pesan: null,
      diambilPada: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({
      tersedia: false,
      mode: 'snapshot_fallback',
      statusData: 'AKTUAL',
      sumber: 'PIHPS Nasional, Bank Indonesia (Snapshot Fallback)',
      urlSumber: 'https://www.bi.go.id/hargapangan/TabelHarga/PasarTradisionalKomoditas',
      provinsiId,
      namaProvinsi: prov.nama,
      komoditas,
      hargaLive: null,
      tanggalLive: null,
      hargaSnapshot: terakhirSnapshot?.harga ?? null,
      tanggalSnapshot: terakhirSnapshot?.tanggal ?? null,
      selisihSnapshotRupiah: null,
      selisihSnapshotPersen: null,
      pesan:
        'Portal PIHPS BI tidak merespons dalam 8 detik. Aplikasi tetap menampilkan data snapshot resmi dengan aman.',
      diambilPada: new Date().toISOString(),
    });
  }
}
